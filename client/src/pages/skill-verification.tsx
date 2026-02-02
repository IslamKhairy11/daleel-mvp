import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { 
  ArrowLeft, ArrowRight, CheckCircle2, Clock, Target, Award, 
  FileText, User, Loader2, AlertCircle, TrendingUp, Shield
} from "lucide-react";

interface SkillVerificationProps {
  user: any;
  profile: any;
}

interface Skill {
  id: string;
  skillName: string;
  category: string;
  description: string;
}

interface Scenario {
  id: string;
  scenarioText: string;
  options: { id: string; text: string; score: number }[];
  timeLimitSeconds: number;
  difficulty: string;
}

interface VerificationResult {
  skillId: string;
  skillName: string;
  confidenceScore: number;
  signalBreakdown: {
    scenarioScore: number;
    evidenceScore: number;
    selfReportScore: number;
  };
  explanation: string;
  verificationStatus: string;
  benchmarkComparison?: { roleName: string; meetsMinimum: boolean; meetsTarget: boolean }[];
}

const EXPERIENCE_OPTIONS = [
  { value: "0-1", label: "Less than 1 year" },
  { value: "1-3", label: "1-3 years" },
  { value: "3-5", label: "3-5 years" },
  { value: "5-10", label: "5-10 years" },
  { value: "10+", label: "10+ years" },
];

const TOOL_OPTIONS = [
  "Revit", "AutoCAD", "Navisworks", "BIM 360", "Dynamo",
  "SketchUp", "Rhino", "Grasshopper", "Civil 3D", "Robot Structural",
  "ETABS", "SAP2000", "Tekla", "Bluebeam", "MS Project"
];

export default function SkillVerificationPage({ user, profile }: SkillVerificationProps) {
  const { toast } = useToast();
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [step, setStep] = useState<"select" | "scenario" | "evidence" | "self-report" | "result">("select");
  const [scenarioAnswer, setScenarioAnswer] = useState<string>("");
  const [evidenceDescription, setEvidenceDescription] = useState("");
  const [yearsExperience, setYearsExperience] = useState("");
  const [toolsUsed, setToolsUsed] = useState<string[]>([]);
  const [projectCount, setProjectCount] = useState<number>(0);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(120);
  const [timerActive, setTimerActive] = useState(false);

  const { data: skills, isLoading: loadingSkills } = useQuery<Skill[]>({
    queryKey: ["/api/verification/skills"],
  });

  const { data: userScores } = useQuery<any[]>({
    queryKey: ["/api/verification/skills/my-scores"],
    enabled: !!user,
  });

  const { data: scenario, isLoading: loadingScenario } = useQuery<Scenario>({
    queryKey: ["/api/verification/skills", selectedSkill?.id, "scenario"],
    enabled: !!selectedSkill && step === "scenario",
  });

  useEffect(() => {
    if (scenario && step === "scenario" && !timerActive) {
      setTimeRemaining(scenario.timeLimitSeconds || 120);
      setTimerActive(true);
    }
  }, [scenario, step]);

  useEffect(() => {
    if (timerActive && timeRemaining > 0) {
      const timer = setTimeout(() => setTimeRemaining(timeRemaining - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [timerActive, timeRemaining]);

  const verifyMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/verification/skills/verify", data);
      return response.json();
    },
    onSuccess: (data) => {
      setResult(data);
      setStep("result");
      queryClient.invalidateQueries({ queryKey: ["/api/verification/skills/my-scores"] });
      toast({
        title: "Skill Verified!",
        description: `Your ${data.skillName} confidence score is ${Math.round(data.confidenceScore * 100)}%`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Verification Failed",
        description: error.message || "Failed to verify skill.",
        variant: "destructive",
      });
    },
  });

  const handleSkillSelect = (skill: Skill) => {
    setSelectedSkill(skill);
    setStep("scenario");
    setScenarioAnswer("");
    setEvidenceDescription("");
    setYearsExperience("");
    setToolsUsed([]);
    setProjectCount(0);
    setTimerActive(false);
  };

  const handleNextStep = () => {
    if (step === "scenario") {
      setStep("evidence");
      setTimerActive(false);
    } else if (step === "evidence") {
      setStep("self-report");
    } else if (step === "self-report") {
      verifyMutation.mutate({
        skillId: selectedSkill?.id,
        scenarioResponse: scenarioAnswer ? { selectedOptionId: scenarioAnswer } : null,
        evidence: evidenceDescription ? { description: evidenceDescription, type: "project_description" } : null,
        selfReport: {
          yearsExperience,
          toolsUsed,
          projectCount,
        },
      });
    }
  };

  const handleBack = () => {
    if (step === "scenario") {
      setStep("select");
      setSelectedSkill(null);
    } else if (step === "evidence") {
      setStep("scenario");
    } else if (step === "self-report") {
      setStep("evidence");
    } else if (step === "result") {
      setStep("select");
      setSelectedSkill(null);
      setResult(null);
    }
  };

  const getStepProgress = () => {
    const steps = ["select", "scenario", "evidence", "self-report", "result"];
    return ((steps.indexOf(step) + 1) / steps.length) * 100;
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      technical: "bg-blue-500",
      coordination: "bg-purple-500",
      design: "bg-pink-500",
      management: "bg-orange-500",
      software: "bg-green-500",
      domain: "bg-cyan-500",
    };
    return colors[category] || "bg-gray-500";
  };

  const getExistingScore = (skillId: string) => {
    return userScores?.find((s: any) => s.skillId === skillId);
  };

  if (loadingSkills) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="container max-w-4xl mx-auto py-8 px-4">
        <div className="mb-6">
          <Link href="/talent-dashboard">
            <Button variant="ghost" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Skill Verification</h1>
          <p className="text-gray-600">
            Verify your skills through scenario-based assessments and build your verified profile
          </p>
        </div>

        <Progress value={getStepProgress()} className="mb-8" />

        {step === "select" && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-teal-600" />
                  Select a Skill to Verify
                </CardTitle>
                <CardDescription>
                  Choose from available skills to begin your verification process
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {skills?.map((skill) => {
                    const existing = getExistingScore(skill.id);
                    return (
                      <Card
                        key={skill.id}
                        className={`cursor-pointer transition-all hover:shadow-md border-2 ${
                          existing ? "border-green-200 bg-green-50/50" : "border-transparent hover:border-teal-200"
                        }`}
                        onClick={() => handleSkillSelect(skill)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge className={`${getCategoryColor(skill.category)} text-white text-xs`}>
                                  {skill.category}
                                </Badge>
                                {existing && (
                                  <Badge variant="outline" className="text-green-600 border-green-300">
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    Verified
                                  </Badge>
                                )}
                              </div>
                              <h3 className="font-semibold text-gray-900">{skill.skillName}</h3>
                              <p className="text-sm text-gray-500 mt-1">{skill.description}</p>
                              {existing && (
                                <div className="mt-2 flex items-center gap-2">
                                  <Progress value={existing.confidenceScore * 100} className="h-2 flex-1" />
                                  <span className="text-sm font-medium text-teal-600">
                                    {Math.round(existing.confidenceScore * 100)}%
                                  </span>
                                </div>
                              )}
                            </div>
                            <ArrowRight className="h-5 w-5 text-gray-400" />
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {userScores && userScores.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-teal-600" />
                    Your Verified Skills
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {userScores.map((score: any) => (
                      <div key={score.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Shield className="h-5 w-5 text-teal-600" />
                          <div>
                            <p className="font-medium">{score.skill?.skillName}</p>
                            <p className="text-xs text-gray-500">
                              Verified {new Date(score.lastVerifiedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Progress value={score.confidenceScore * 100} className="w-24 h-2" />
                          <span className="text-sm font-semibold text-teal-600">
                            {Math.round(score.confidenceScore * 100)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {step === "scenario" && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-teal-600" />
                    Scenario Assessment
                  </CardTitle>
                  <CardDescription>
                    {selectedSkill?.skillName} - Read carefully and select the best response
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Clock className={`h-4 w-4 ${timeRemaining < 30 ? "text-red-500" : "text-gray-500"}`} />
                  <span className={timeRemaining < 30 ? "text-red-500 font-medium" : "text-gray-600"}>
                    {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, "0")}
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {loadingScenario ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
                </div>
              ) : scenario ? (
                <>
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <p className="text-gray-800 leading-relaxed">{scenario.scenarioText}</p>
                  </div>

                  <RadioGroup value={scenarioAnswer} onValueChange={setScenarioAnswer} className="space-y-3">
                    {scenario.options.map((option) => (
                      <div
                        key={option.id}
                        className={`flex items-start space-x-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                          scenarioAnswer === option.id
                            ? "border-teal-500 bg-teal-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        onClick={() => setScenarioAnswer(option.id)}
                      >
                        <RadioGroupItem value={option.id} id={option.id} className="mt-0.5" />
                        <Label htmlFor={option.id} className="cursor-pointer text-gray-700 leading-relaxed">
                          {option.text}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <AlertCircle className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                  <p>No scenario available for this skill yet.</p>
                </div>
              )}

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={handleBack}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                <Button onClick={handleNextStep} disabled={!scenarioAnswer && scenario !== null}>
                  Continue
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === "evidence" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-teal-600" />
                Evidence Submission (Optional)
              </CardTitle>
              <CardDescription>
                Provide examples of your work to strengthen your verification
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="evidence">Describe a relevant project or experience</Label>
                <Textarea
                  id="evidence"
                  placeholder="Describe a project where you applied this skill. Include details about your role, challenges faced, and outcomes achieved..."
                  value={evidenceDescription}
                  onChange={(e) => setEvidenceDescription(e.target.value)}
                  className="mt-2 min-h-[150px]"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Detailed descriptions strengthen your verification score
                </p>
              </div>

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={handleBack}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                <Button onClick={handleNextStep}>
                  {evidenceDescription ? "Continue" : "Skip"}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === "self-report" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-teal-600" />
                Experience Profile
              </CardTitle>
              <CardDescription>
                Tell us about your background with {selectedSkill?.skillName}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label>Years of Experience</Label>
                <Select value={yearsExperience} onValueChange={setYearsExperience}>
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder="Select experience level" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPERIENCE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Related Tools Used</Label>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {TOOL_OPTIONS.map((tool) => (
                    <div key={tool} className="flex items-center space-x-2">
                      <Checkbox
                        id={tool}
                        checked={toolsUsed.includes(tool)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setToolsUsed([...toolsUsed, tool]);
                          } else {
                            setToolsUsed(toolsUsed.filter((t) => t !== tool));
                          }
                        }}
                      />
                      <Label htmlFor={tool} className="text-sm cursor-pointer">
                        {tool}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="projectCount">Number of Related Projects</Label>
                <Input
                  id="projectCount"
                  type="number"
                  min="0"
                  max="100"
                  value={projectCount}
                  onChange={(e) => setProjectCount(parseInt(e.target.value) || 0)}
                  className="mt-2 w-32"
                />
              </div>

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={handleBack}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                <Button onClick={handleNextStep} disabled={!yearsExperience || verifyMutation.isPending}>
                  {verifyMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Complete Verification
                      <CheckCircle2 className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === "result" && result && (
          <div className="space-y-6">
            <Card className="border-2 border-teal-200 bg-gradient-to-br from-teal-50 to-white">
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 w-20 h-20 rounded-full bg-teal-100 flex items-center justify-center">
                  <Award className="h-10 w-10 text-teal-600" />
                </div>
                <CardTitle className="text-2xl">Verification Complete!</CardTitle>
                <CardDescription>
                  Your {result.skillName} skill has been verified
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center">
                  <div className="text-5xl font-bold text-teal-600 mb-2">
                    {Math.round(result.confidenceScore * 100)}%
                  </div>
                  <p className="text-gray-600">Confidence Score</p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-white rounded-lg shadow-sm">
                    <Target className="h-6 w-6 mx-auto mb-2 text-blue-500" />
                    <p className="text-sm text-gray-500">Scenario</p>
                    <p className="font-semibold">{Math.round(result.signalBreakdown.scenarioScore * 100)}%</p>
                  </div>
                  <div className="text-center p-4 bg-white rounded-lg shadow-sm">
                    <FileText className="h-6 w-6 mx-auto mb-2 text-purple-500" />
                    <p className="text-sm text-gray-500">Evidence</p>
                    <p className="font-semibold">{Math.round(result.signalBreakdown.evidenceScore * 100)}%</p>
                  </div>
                  <div className="text-center p-4 bg-white rounded-lg shadow-sm">
                    <User className="h-6 w-6 mx-auto mb-2 text-orange-500" />
                    <p className="text-sm text-gray-500">Experience</p>
                    <p className="font-semibold">{Math.round(result.signalBreakdown.selfReportScore * 100)}%</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-lg">
                  <p className="text-gray-700 leading-relaxed">{result.explanation}</p>
                </div>

                {result.benchmarkComparison && result.benchmarkComparison.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-teal-600" />
                      Role Comparison
                    </h3>
                    <div className="space-y-2">
                      {result.benchmarkComparison.map((benchmark) => (
                        <div
                          key={benchmark.roleName}
                          className="flex items-center justify-between p-3 bg-white rounded-lg"
                        >
                          <span className="text-gray-700">{benchmark.roleName}</span>
                          <div className="flex gap-2">
                            <Badge variant={benchmark.meetsMinimum ? "default" : "outline"}>
                              {benchmark.meetsMinimum ? "Meets Minimum" : "Below Minimum"}
                            </Badge>
                            {benchmark.meetsTarget && (
                              <Badge className="bg-green-500">Target Met</Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-center gap-4 pt-4">
                  <Button variant="outline" onClick={handleBack}>
                    Verify Another Skill
                  </Button>
                  <Link href="/talent-dashboard">
                    <Button>Return to Dashboard</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
