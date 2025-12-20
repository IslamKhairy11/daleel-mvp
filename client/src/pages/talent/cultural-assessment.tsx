import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Brain, ChevronRight, ChevronLeft, Check, Loader2, Target, Users, Zap, Heart, Shield } from "lucide-react";
import { Link } from "wouter";

interface Question {
  id: string;
  module: string;
  type: "likert" | "situational" | "choice";
  question: string;
  options?: { value: string | number; label: string }[];
}

interface AssessmentResult {
  work_personality: Record<string, number>;
  work_style: Record<string, number>;
  team_behavior: Record<string, string | number>;
  communication_style: Record<string, string | number>;
  values_profile: Record<string, number>;
  pressure_profile: Record<string, string | number>;
  motivation_drivers: Record<string, number>;
  cultural_fit_vector: {
    work_discipline: number;
    team_compatibility: number;
    leadership_potential: number;
    culture_adaptability: number;
    pressure_resilience: number;
  };
}

const MODULE_INFO: Record<string, { title: string; icon: any; color: string }> = {
  work_personality: { title: "Work Personality", icon: Brain, color: "bg-purple-500" },
  work_style: { title: "Work Style", icon: Target, color: "bg-blue-500" },
  team_behavior: { title: "Team Behavior", icon: Users, color: "bg-green-500" },
  communication_style: { title: "Communication", icon: Zap, color: "bg-yellow-500" },
  values_profile: { title: "Values & Culture", icon: Heart, color: "bg-pink-500" },
  pressure_profile: { title: "Pressure Response", icon: Shield, color: "bg-red-500" },
  motivation_drivers: { title: "Motivation", icon: Target, color: "bg-teal-500" },
};

export default function CulturalAssessment() {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, number | string>>({});
  const [showResults, setShowResults] = useState(false);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const { toast } = useToast();

  const { data: questions = [], isLoading: questionsLoading } = useQuery<Question[]>({
    queryKey: ['/api/cultural-assessment/questions'],
  });

  const submitMutation = useMutation({
    mutationFn: async (data: { responses: { questionId: string; answer: number | string }[] }) => {
      return apiRequest('POST', '/api/cultural-assessment/submit', data);
    },
    onSuccess: (data: any) => {
      setResult(data.result);
      setShowResults(true);
      queryClient.invalidateQueries({ queryKey: ['/api/cultural-assessment/result'] });
      queryClient.invalidateQueries({ predicate: (query) => {
        const key = query.queryKey[0]?.toString() || '';
        return key.includes('/api/talent/profile') || key.includes('/api/digital-twin');
      }});
      toast({ title: "Assessment Complete", description: "Your cultural profile has been generated and saved to your Career Digital Twin" });
    },
    onError: (error: any) => {
      toast({ title: "Submission Failed", description: error.message, variant: "destructive" });
    },
  });

  const currentQuestion = questions[currentQuestionIndex];
  const progress = questions.length > 0 ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;
  const currentModule = currentQuestion?.module;
  const moduleInfo = currentModule ? MODULE_INFO[currentModule] : null;

  const handleAnswer = (value: number | string) => {
    if (!currentQuestion) return;
    setResponses({ ...responses, [currentQuestion.id]: value });
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = () => {
    const formattedResponses = Object.entries(responses).map(([questionId, answer]) => ({
      questionId,
      answer,
    }));
    submitMutation.mutate({ responses: formattedResponses });
  };

  const isAnswered = currentQuestion && responses[currentQuestion.id] !== undefined;
  const allAnswered = questions.length > 0 && questions.every(q => responses[q.id] !== undefined);

  if (questionsLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 text-teal-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading assessment...</p>
        </div>
      </div>
    );
  }

  if (showResults && result) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <Card className="mb-6">
            <CardHeader className="text-center border-b bg-gradient-to-r from-teal-50 to-white">
              <div className="flex justify-center mb-4">
                <div className="p-4 bg-teal-100 rounded-full">
                  <Check className="h-8 w-8 text-teal-600" />
                </div>
              </div>
              <CardTitle className="text-2xl" data-testid="text-assessment-complete">Assessment Complete!</CardTitle>
              <CardDescription>Your cultural and work personality profile has been generated</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-teal-600" />
                Cultural Fit Vector
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                {Object.entries(result.cultural_fit_vector).map(([key, value]) => (
                  <div key={key} className="bg-gray-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-teal-600 mb-1">
                      {Math.round(value * 100)}%
                    </div>
                    <div className="text-sm text-gray-600 capitalize">
                      {key.replace(/_/g, " ")}
                    </div>
                    <Progress value={value * 100} className="h-2 mt-2" />
                  </div>
                ))}
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-purple-50 rounded-lg p-4">
                  <h4 className="font-medium text-purple-700 mb-3 flex items-center gap-2">
                    <Brain className="h-4 w-4" />
                    Work Personality
                  </h4>
                  <div className="space-y-2">
                    {Object.entries(result.work_personality || {}).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600 capitalize">{key.replace(/_/g, " ")}</span>
                        <div className="flex items-center gap-2">
                          <Progress value={Number(value) * 100} className="w-24 h-2" />
                          <span className="text-sm font-medium w-12 text-right">{Math.round(Number(value) * 100)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-teal-50 rounded-lg p-4">
                  <h4 className="font-medium text-teal-700 mb-3 flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Motivation Drivers
                  </h4>
                  <div className="space-y-2">
                    {Object.entries(result.motivation_drivers || {}).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600 capitalize">{key.replace(/_/g, " ")}</span>
                        <div className="flex items-center gap-2">
                          <Progress value={Number(value) * 100} className="w-24 h-2" />
                          <span className="text-sm font-medium w-12 text-right">{Math.round(Number(value) * 100)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-medium text-blue-700 mb-3 flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Work Style
                  </h4>
                  <div className="space-y-2">
                    {Object.entries(result.work_style || {}).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600 capitalize">{key.replace(/_/g, " ")}</span>
                        <div className="flex items-center gap-2">
                          <Progress value={Number(value) * 100} className="w-24 h-2" />
                          <span className="text-sm font-medium w-12 text-right">{Math.round(Number(value) * 100)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-pink-50 rounded-lg p-4">
                  <h4 className="font-medium text-pink-700 mb-3 flex items-center gap-2">
                    <Heart className="h-4 w-4" />
                    Values Profile
                  </h4>
                  <div className="space-y-2">
                    {Object.entries(result.values_profile || {}).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600 capitalize">{key.replace(/_/g, " ")}</span>
                        <div className="flex items-center gap-2">
                          <Progress value={Number(value) * 100} className="w-24 h-2" />
                          <span className="text-sm font-medium w-12 text-right">{Math.round(Number(value) * 100)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4 mt-6">
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-3 mb-2">
                    <Users className="h-5 w-5 text-green-600" />
                    <span className="font-medium text-green-700">Team Role</span>
                  </div>
                  <Badge className="bg-green-600 capitalize">
                    {String(result.team_behavior?.primary_team_role || "Specialist").replace(/_/g, " ")}
                  </Badge>
                </div>

                <div className="p-4 bg-yellow-50 rounded-lg">
                  <div className="flex items-center gap-3 mb-2">
                    <Zap className="h-5 w-5 text-yellow-600" />
                    <span className="font-medium text-yellow-700">Communication</span>
                  </div>
                  <Badge className="bg-yellow-600 capitalize">
                    {String(result.communication_style?.conflict_response || "Collaborative").replace(/_/g, " ")}
                  </Badge>
                </div>

                <div className="p-4 bg-red-50 rounded-lg">
                  <div className="flex items-center gap-3 mb-2">
                    <Shield className="h-5 w-5 text-red-600" />
                    <span className="font-medium text-red-700">Risk Approach</span>
                  </div>
                  <Badge className="bg-red-600 capitalize">
                    {String(result.pressure_profile?.risk_appetite || "Moderate").replace(/_/g, " ")}
                  </Badge>
                </div>
              </div>

              <div className="mt-6 flex gap-4">
                <Link href="/career-twin">
                  <Button className="bg-teal-600 hover:bg-teal-700" data-testid="button-view-twin">
                    View Career Digital Twin
                  </Button>
                </Link>
                <Link href="/talent/dashboard">
                  <Button variant="outline" data-testid="button-back-dashboard">
                    Back to Dashboard
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <Card className="mb-6 border-teal-200">
          <CardHeader className="bg-gradient-to-r from-teal-50 to-white">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2" data-testid="text-assessment-title">
                  <Brain className="h-6 w-6 text-teal-600" />
                  Cultural & Work Personality Assessment
                </CardTitle>
                <CardDescription>
                  Help us understand your work style for better job matching
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-teal-600 border-teal-200">
                {currentQuestionIndex + 1} of {questions.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <Progress value={progress} className="h-2 mb-2" />
            <p className="text-xs text-gray-500 text-right">{Math.round(progress)}% complete</p>
          </CardContent>
        </Card>

        {currentQuestion && moduleInfo && (
          <Card className="mb-6" data-testid={`card-question-${currentQuestion.id}`}>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <div className={`p-2 rounded-lg ${moduleInfo.color} bg-opacity-10`}>
                  <moduleInfo.icon className={`h-4 w-4 ${moduleInfo.color.replace('bg-', 'text-')}`} />
                </div>
                <Badge variant="outline">{moduleInfo.title}</Badge>
              </div>
              <CardTitle className="text-lg">{currentQuestion.question}</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={responses[currentQuestion.id]?.toString() || ""}
                onValueChange={(value) => {
                  const numValue = parseInt(value);
                  handleAnswer(isNaN(numValue) ? value : numValue);
                }}
                className="space-y-3"
              >
                {currentQuestion.options?.map((option, index) => (
                  <div
                    key={index}
                    className={`flex items-center space-x-3 p-4 rounded-lg border transition-colors cursor-pointer ${
                      responses[currentQuestion.id]?.toString() === option.value.toString()
                        ? "border-teal-500 bg-teal-50"
                        : "border-gray-200 hover:border-teal-200 hover:bg-gray-50"
                    }`}
                    onClick={() => {
                      const numValue = parseInt(option.value.toString());
                      handleAnswer(isNaN(numValue) ? option.value : numValue);
                    }}
                  >
                    <RadioGroupItem
                      value={option.value.toString()}
                      id={`option-${index}`}
                      data-testid={`option-${option.value}`}
                    />
                    <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
                      {option.label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-between gap-4">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
            data-testid="button-previous"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>

          {currentQuestionIndex === questions.length - 1 ? (
            <Button
              onClick={handleSubmit}
              disabled={!allAnswered || submitMutation.isPending}
              className="bg-teal-600 hover:bg-teal-700"
              data-testid="button-submit"
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  Submit Assessment
                  <Check className="h-4 w-4 ml-1" />
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={!isAnswered}
              className="bg-teal-600 hover:bg-teal-700"
              data-testid="button-next"
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
