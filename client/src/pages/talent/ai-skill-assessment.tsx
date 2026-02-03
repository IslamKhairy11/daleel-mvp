import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { 
  Sparkles, 
  Target, 
  CheckCircle2, 
  ArrowRight, 
  Brain, 
  Loader2,
  AlertCircle,
  Lightbulb,
  Award,
  Clock
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface UseCase {
  id: string;
  skill: string;
  title: string;
  scenario: string;
  context: string;
  expectedDeliverables: string[];
  evaluationCriteria: string[];
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedTime: string;
}

interface AssessmentResult {
  skillId: string;
  skill: string;
  score: number;
  confidenceLevel: "high" | "medium" | "low";
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export default function AISkillAssessment() {
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [currentUseCase, setCurrentUseCase] = useState<UseCase | null>(null);
  const [userResponse, setUserResponse] = useState("");
  const [assessmentResult, setAssessmentResult] = useState<AssessmentResult | null>(null);
  const [step, setStep] = useState<"select" | "assess" | "result">("select");

  const aecSkills = [
    { id: "revit", name: "Revit", category: "BIM Tools", icon: "🏗️" },
    { id: "autocad", name: "AutoCAD", category: "CAD Tools", icon: "📐" },
    { id: "bim-coordination", name: "BIM Coordination", category: "Management", icon: "🔄" },
    { id: "structural-analysis", name: "Structural Analysis", category: "Engineering", icon: "🏛️" },
    { id: "mep-design", name: "MEP Design", category: "Engineering", icon: "⚡" },
    { id: "project-management", name: "Project Management", category: "Management", icon: "📊" },
    { id: "sustainability", name: "Sustainability Design", category: "Specialty", icon: "🌱" },
    { id: "clash-detection", name: "Clash Detection", category: "BIM Tools", icon: "🔍" },
  ];

  const generateUseCaseMutation = useMutation({
    mutationFn: async (skillId: string) => {
      const response = await apiRequest("POST", "/api/ai/generate-use-case", { skillId });
      return response.json();
    },
    onSuccess: (data) => {
      setCurrentUseCase(data.useCase);
      setStep("assess");
    },
  });

  const evaluateResponseMutation = useMutation({
    mutationFn: async (data: { useCaseId: string; skillId: string; response: string }) => {
      const response = await apiRequest("POST", "/api/ai/evaluate-response", data);
      return response.json();
    },
    onSuccess: (data) => {
      setAssessmentResult(data.result);
      setStep("result");
      queryClient.invalidateQueries({ queryKey: ["/api/talent/verified-skills"] });
    },
  });

  const handleSkillSelect = (skillId: string) => {
    setSelectedSkill(skillId);
    setUserResponse("");
    setAssessmentResult(null);
    generateUseCaseMutation.mutate(skillId);
  };

  const handleSubmitResponse = () => {
    if (!currentUseCase || !selectedSkill || !userResponse.trim()) return;
    evaluateResponseMutation.mutate({
      useCaseId: currentUseCase.id,
      skillId: selectedSkill,
      response: userResponse,
    });
  };

  const handleStartNew = () => {
    setSelectedSkill(null);
    setCurrentUseCase(null);
    setUserResponse("");
    setAssessmentResult(null);
    setStep("select");
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "beginner": return "bg-green-100 text-green-700";
      case "intermediate": return "bg-yellow-100 text-yellow-700";
      case "advanced": return "bg-red-100 text-red-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  const getConfidenceColor = (level: string) => {
    switch (level) {
      case "high": return "text-green-600 bg-green-50";
      case "medium": return "text-yellow-600 bg-yellow-50";
      case "low": return "text-red-600 bg-red-50";
      default: return "text-gray-600 bg-gray-50";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-teal-100 rounded-lg">
              <Sparkles className="h-6 w-6 text-teal-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">AI Skill Assessment</h1>
          </div>
          <p className="text-gray-600">
            Verify your skills through AI-generated real-world use cases. Strengthen your Career Digital Twin with verified credentials.
          </p>
        </div>

        {step === "select" && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-teal-600" />
                  Select a Skill to Assess
                </CardTitle>
                <CardDescription>
                  Choose a skill and receive an AI-generated use case tailored to your experience level
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {aecSkills.map((skill) => (
                    <button
                      key={skill.id}
                      onClick={() => handleSkillSelect(skill.id)}
                      disabled={generateUseCaseMutation.isPending}
                      className="p-4 border rounded-xl hover:border-teal-500 hover:bg-teal-50/50 transition-all text-left group disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="text-2xl mb-2">{skill.icon}</div>
                      <h3 className="font-semibold text-gray-900 group-hover:text-teal-700">
                        {skill.name}
                      </h3>
                      <p className="text-sm text-gray-500">{skill.category}</p>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-teal-50 to-blue-50 border-teal-200">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-white rounded-full shadow-sm">
                    <Lightbulb className="h-6 w-6 text-teal-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-1">How it works</h3>
                    <ol className="text-sm text-gray-600 space-y-2">
                      <li className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-xs flex items-center justify-center">1</span>
                        Select a skill you want to verify
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-xs flex items-center justify-center">2</span>
                        AI generates a real-world use case scenario
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-xs flex items-center justify-center">3</span>
                        Describe how you would approach the scenario
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-xs flex items-center justify-center">4</span>
                        Receive AI evaluation and skill verification
                      </li>
                    </ol>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {step === "assess" && currentUseCase && (
          <div className="space-y-6">
            <Card>
              <CardHeader className="border-b">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-teal-100 rounded-lg">
                      <Brain className="h-5 w-5 text-teal-600" />
                    </div>
                    <div>
                      <CardTitle>{currentUseCase.title}</CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline">{currentUseCase.skill}</Badge>
                        <Badge className={getDifficultyColor(currentUseCase.difficulty)}>
                          {currentUseCase.difficulty}
                        </Badge>
                        <div className="flex items-center text-sm text-gray-500">
                          <Clock className="h-4 w-4 mr-1" />
                          {currentUseCase.estimatedTime}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Scenario</h4>
                  <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">
                    {currentUseCase.scenario}
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Context</h4>
                  <p className="text-gray-600">{currentUseCase.context}</p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Expected Deliverables</h4>
                    <ul className="space-y-1">
                      {currentUseCase.expectedDeliverables.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                          <CheckCircle2 className="h-4 w-4 text-teal-500 mt-0.5 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Evaluation Criteria</h4>
                    <ul className="space-y-1">
                      {currentUseCase.evaluationCriteria.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                          <Target className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Your Approach</h4>
                  <Textarea
                    value={userResponse}
                    onChange={(e) => setUserResponse(e.target.value)}
                    placeholder="Describe in detail how you would approach this scenario. Include your methodology, tools you would use, key considerations, and expected outcomes..."
                    rows={8}
                    className="w-full"
                  />
                  <p className="text-sm text-gray-500 mt-2">
                    Minimum 100 characters recommended for accurate assessment
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={handleStartNew}
                  >
                    Choose Different Skill
                  </Button>
                  <Button
                    onClick={handleSubmitResponse}
                    disabled={userResponse.length < 50 || evaluateResponseMutation.isPending}
                    className="bg-teal-600 hover:bg-teal-700"
                  >
                    {evaluateResponseMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Evaluating...
                      </>
                    ) : (
                      <>
                        Submit for Assessment
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {step === "result" && assessmentResult && (
          <div className="space-y-6">
            <Card className="border-2 border-teal-200">
              <CardHeader className="bg-gradient-to-r from-teal-50 to-blue-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white rounded-full shadow-sm">
                      <Award className="h-6 w-6 text-teal-600" />
                    </div>
                    <div>
                      <CardTitle>Assessment Complete</CardTitle>
                      <CardDescription>Your skill verification results for {assessmentResult.skill}</CardDescription>
                    </div>
                  </div>
                  <Badge className={`${getConfidenceColor(assessmentResult.confidenceLevel)} text-lg px-4 py-2`}>
                    {assessmentResult.confidenceLevel.toUpperCase()} Confidence
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <div className="text-5xl font-bold text-teal-600">
                      {Math.round(assessmentResult.score * 100)}%
                    </div>
                    <p className="text-sm text-gray-500 mt-1">Skill Score</p>
                  </div>
                  <div className="flex-1">
                    <Progress 
                      value={assessmentResult.score * 100} 
                      className="h-4"
                    />
                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                      <span>0%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">AI Feedback</h4>
                  <p className="text-gray-700">{assessmentResult.feedback}</p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h4 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5" />
                      Strengths
                    </h4>
                    <ul className="space-y-2">
                      {assessmentResult.strengths.map((item, i) => (
                        <li key={i} className="text-sm text-green-700 flex items-start gap-2">
                          <span className="text-green-500">•</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <h4 className="font-semibold text-yellow-800 mb-2 flex items-center gap-2">
                      <AlertCircle className="h-5 w-5" />
                      Areas for Improvement
                    </h4>
                    <ul className="space-y-2">
                      {assessmentResult.improvements.map((item, i) => (
                        <li key={i} className="text-sm text-yellow-700 flex items-start gap-2">
                          <span className="text-yellow-500">•</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={handleStartNew}
                  >
                    Assess Another Skill
                  </Button>
                  <Button
                    className="bg-teal-600 hover:bg-teal-700"
                    onClick={() => window.location.href = "/career-twin"}
                  >
                    View Career Digital Twin
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {(generateUseCaseMutation.isPending) && (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <Loader2 className="h-12 w-12 animate-spin text-teal-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900">Generating Use Case</h3>
                <p className="text-gray-500 mt-2">
                  AI is creating a personalized scenario for your skill assessment...
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
