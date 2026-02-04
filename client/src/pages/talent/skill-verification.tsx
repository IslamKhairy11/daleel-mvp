import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Upload, FileText, Link as LinkIcon, CheckCircle, Clock, 
  Sparkles, ArrowRight, AlertCircle, Target, Lightbulb
} from "lucide-react";
import { Link } from "wouter";

interface SkillMapSkill {
  skillName: string;
  category: string;
  importance: string;
  verificationMethods: string[];
  expectedOutputTypes: string[];
  evaluationCriteria: string[];
  timeEstimateMinutes: number;
}

interface CaseSimulation {
  title: string;
  scenarioText: string;
  context: string;
  deliverables: string[];
  expectedInputTypes: string[];
  timeEstimateMinutes: number;
  difficulty: string;
}

export default function SkillVerification() {
  const { toast } = useToast();
  const [step, setStep] = useState<"setup" | "skills" | "case" | "submit">("setup");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [currentCaseId, setCurrentCaseId] = useState<string | null>(null);
  const [currentCase, setCurrentCase] = useState<CaseSimulation | null>(null);
  const [response, setResponse] = useState("");
  const [externalLink, setExternalLink] = useState("");
  const [linkType, setLinkType] = useState("portfolio");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const [setupData, setSetupData] = useState({
    role: "",
    industry: "aec",
    seniorityLevel: "mid"
  });

  const { data: cdtData } = useQuery({
    queryKey: ["/api/v2/cdt/profile"],
  });

  const skillMapMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch("/api/v2/skill-maps/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error("Failed to generate skill map");
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({ title: "Skill Map Generated", description: `Found ${data.skills.length} skills to verify.` });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const caseMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch("/api/v2/cases/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error("Failed to generate case");
      return response.json();
    },
    onSuccess: (data: any) => {
      setCurrentCaseId(data.id);
      setCurrentCase(data.case);
      setStep("case");
      toast({ title: "Case Generated", description: "Your skill verification scenario is ready." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const submitMutation = useMutation({
    mutationFn: async (data: any) => {
      const formData = new FormData();
      formData.append("artifactType", data.artifactType);
      formData.append("targetSkills", JSON.stringify(selectedSkills));
      formData.append("caseSimulationId", currentCaseId || "");
      formData.append("description", `Response to case: ${currentCase?.title}`);
      
      if (data.textResponse) {
        formData.append("textResponse", data.textResponse);
      }
      if (data.externalUrl) {
        formData.append("externalUrl", data.externalUrl);
        formData.append("linkType", data.linkType);
      }
      if (data.file) {
        formData.append("file", data.file);
      }

      const response = await fetch("/api/v2/evidence/upload", {
        method: "POST",
        body: formData,
        credentials: "include"
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to submit");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Evidence Submitted", description: "Your response has been submitted for evaluation." });
      setStep("submit");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const handleGenerateSkillMap = () => {
    if (!setupData.role) {
      toast({ title: "Error", description: "Please enter your role", variant: "destructive" });
      return;
    }
    skillMapMutation.mutate(setupData);
  };

  const handleGenerateCase = () => {
    if (selectedSkills.length === 0) {
      toast({ title: "Error", description: "Please select at least one skill", variant: "destructive" });
      return;
    }
    caseMutation.mutate({
      ...setupData,
      targetSkills: selectedSkills
    });
  };

  const handleSubmitEvidence = () => {
    if (!response && !externalLink && !uploadedFile) {
      toast({ title: "Error", description: "Please provide a response, link, or file", variant: "destructive" });
      return;
    }

    const data: any = {};
    
    if (response) {
      data.artifactType = "text_response";
      data.textResponse = response;
    } else if (externalLink) {
      data.artifactType = "external_link";
      data.externalUrl = externalLink;
      data.linkType = linkType;
    } else if (uploadedFile) {
      data.artifactType = "file_upload";
      data.file = uploadedFile;
    }

    submitMutation.mutate(data);
  };

  const skills = skillMapMutation.data?.skills as SkillMapSkill[] || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-lg flex items-center justify-center">
              <Target className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-gray-900">Skill Verification</h1>
              <p className="text-sm text-gray-500">Prove your expertise with real scenarios</p>
            </div>
          </div>
          <Link href="/talent/cdt-builder">
            <Button variant="outline">Back to Profile</Button>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center gap-2 mb-8">
          {["setup", "skills", "case", "submit"].map((s, i) => (
            <div key={s} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === s ? "bg-teal-600 text-white" : 
                ["setup", "skills", "case", "submit"].indexOf(step) > i ? "bg-teal-100 text-teal-600" : 
                "bg-gray-200 text-gray-500"
              }`}>
                {["setup", "skills", "case", "submit"].indexOf(step) > i ? <CheckCircle className="h-4 w-4" /> : i + 1}
              </div>
              {i < 3 && <div className={`w-12 h-0.5 ${
                ["setup", "skills", "case", "submit"].indexOf(step) > i ? "bg-teal-600" : "bg-gray-200"
              }`} />}
            </div>
          ))}
        </div>

        {step === "setup" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-teal-600" />
                Generate Your Skill Map
              </CardTitle>
              <CardDescription>
                We'll create a personalized skill verification plan based on your role and industry.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="role">Your Role</Label>
                <Input
                  id="role"
                  placeholder="e.g., Senior BIM Engineer, Financial Analyst, Product Manager"
                  value={setupData.role}
                  onChange={(e) => setSetupData({ ...setupData, role: e.target.value })}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Industry</Label>
                  <Select value={setupData.industry} onValueChange={(v) => setSetupData({ ...setupData, industry: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="aec">Architecture, Engineering & Construction</SelectItem>
                      <SelectItem value="technology">Technology</SelectItem>
                      <SelectItem value="finance">Finance</SelectItem>
                      <SelectItem value="healthcare">Healthcare</SelectItem>
                      <SelectItem value="consulting">Consulting</SelectItem>
                      <SelectItem value="operations">Operations</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Seniority Level</Label>
                  <Select value={setupData.seniorityLevel} onValueChange={(v) => setSetupData({ ...setupData, seniorityLevel: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="junior">Junior</SelectItem>
                      <SelectItem value="mid">Mid-Level</SelectItem>
                      <SelectItem value="senior">Senior</SelectItem>
                      <SelectItem value="lead">Lead</SelectItem>
                      <SelectItem value="principal">Principal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button 
                className="w-full mt-4" 
                onClick={handleGenerateSkillMap}
                disabled={skillMapMutation.isPending}
              >
                {skillMapMutation.isPending ? "Generating..." : "Generate Skill Map"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>

              {skills.length > 0 && (
                <div className="mt-6 pt-6 border-t">
                  <h3 className="font-semibold mb-4">Select skills to verify:</h3>
                  <div className="grid gap-2">
                    {skills.map((skill, i) => (
                      <div
                        key={i}
                        className={`p-4 border rounded-lg cursor-pointer transition-all ${
                          selectedSkills.includes(skill.skillName) 
                            ? "border-teal-500 bg-teal-50" 
                            : "hover:border-gray-300"
                        }`}
                        onClick={() => {
                          if (selectedSkills.includes(skill.skillName)) {
                            setSelectedSkills(selectedSkills.filter(s => s !== skill.skillName));
                          } else {
                            setSelectedSkills([...selectedSkills, skill.skillName]);
                          }
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{skill.skillName}</div>
                            <div className="text-sm text-gray-500">
                              {skill.category} • {skill.timeEstimateMinutes} min
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={skill.importance === "critical" ? "destructive" : skill.importance === "important" ? "default" : "secondary"}>
                              {skill.importance}
                            </Badge>
                            {selectedSkills.includes(skill.skillName) && (
                              <CheckCircle className="h-5 w-5 text-teal-600" />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Button 
                    className="w-full mt-4" 
                    onClick={() => {
                      setStep("skills");
                      handleGenerateCase();
                    }}
                    disabled={selectedSkills.length === 0 || caseMutation.isPending}
                  >
                    {caseMutation.isPending ? "Generating Case..." : `Verify ${selectedSkills.length} Skills`}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {step === "skills" && caseMutation.isPending && (
          <Card>
            <CardContent className="py-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
              <h3 className="font-semibold text-lg mb-2">Generating Your Scenario</h3>
              <p className="text-gray-500">Creating a realistic case study for your skills...</p>
            </CardContent>
          </Card>
        )}

        {step === "case" && currentCase && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{currentCase.difficulty}</Badge>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Clock className="h-4 w-4" />
                    ~{currentCase.timeEstimateMinutes} minutes
                  </div>
                </div>
                <CardTitle className="mt-2">{currentCase.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="prose prose-sm max-w-none">
                  <p className="whitespace-pre-wrap">{currentCase.scenarioText}</p>
                </div>

                {currentCase.context && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-amber-500" />
                      Additional Context
                    </h4>
                    <p className="text-sm text-gray-600">{currentCase.context}</p>
                  </div>
                )}

                <div className="bg-teal-50 p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Expected Deliverables:</h4>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    {currentCase.deliverables.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Your Response</CardTitle>
                <CardDescription>
                  Submit your solution - text, files, or links to your work
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Written Response</Label>
                  <Textarea
                    placeholder="Describe your approach, decisions, and rationale..."
                    className="min-h-[200px]"
                    value={response}
                    onChange={(e) => setResponse(e.target.value)}
                  />
                </div>

                <div className="border-t pt-4">
                  <Label className="mb-2 block">Or attach evidence:</Label>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <LinkIcon className="h-4 w-4" />
                        <Label>External Link</Label>
                      </div>
                      <div className="flex gap-2">
                        <Select value={linkType} onValueChange={setLinkType}>
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="github">GitHub</SelectItem>
                            <SelectItem value="behance">Behance</SelectItem>
                            <SelectItem value="portfolio">Portfolio</SelectItem>
                            <SelectItem value="drive">Drive</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          placeholder="https://..."
                          value={externalLink}
                          onChange={(e) => setExternalLink(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Upload className="h-4 w-4" />
                        <Label>Upload File</Label>
                      </div>
                      <Input
                        type="file"
                        onChange={(e) => setUploadedFile(e.target.files?.[0] || null)}
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rvt,.dwg"
                      />
                      {uploadedFile && (
                        <div className="text-sm text-gray-500 flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          {uploadedFile.name}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <Button 
                  className="w-full" 
                  onClick={handleSubmitEvidence}
                  disabled={submitMutation.isPending || (!response && !externalLink && !uploadedFile)}
                >
                  {submitMutation.isPending ? "Submitting..." : "Submit Response"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {step === "submit" && (
          <Card className="text-center py-12">
            <CardContent>
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Submitted Successfully!</h2>
              <p className="text-gray-500 mb-6">
                Your response has been submitted for evaluation. We'll analyze your evidence and update your skill signals.
              </p>
              <div className="flex gap-4 justify-center">
                <Button variant="outline" onClick={() => {
                  setStep("setup");
                  setSelectedSkills([]);
                  setCurrentCase(null);
                  setResponse("");
                  setExternalLink("");
                  setUploadedFile(null);
                }}>
                  Verify More Skills
                </Button>
                <Link href="/talent/cdt-builder">
                  <Button>Back to Profile</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
