import { useState } from "react";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Copy, Check, HelpCircle, Target, Lightbulb, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function InterviewAssistant() {
  const [role, setRole] = useState("");
  const [seniority, setSeniority] = useState("mid");
  const [skillFocus, setSkillFocus] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [questions, setQuestions] = useState<any[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const generateQuestions = async () => {
    if (!role) {
      toast({ title: "Please enter a role", variant: "destructive" });
      return;
    }

    setIsGenerating(true);
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const mockQuestions = [
      {
        category: "Technical",
        question: `Can you describe your experience with ${skillFocus || 'BIM software'} and how you've used it in previous projects?`,
        expectedAnswer: "Look for specific project examples, depth of knowledge in the tool, and understanding of best practices.",
        scoringRubric: "1-2: Basic usage | 3-4: Proficient with examples | 5: Expert with leadership experience"
      },
      {
        category: "Problem Solving",
        question: "Tell me about a time when you faced a significant technical challenge on a project. How did you approach solving it?",
        expectedAnswer: "Assess analytical thinking, creativity, and ability to work under pressure.",
        scoringRubric: "1-2: Vague answer | 3-4: Clear methodology | 5: Outstanding problem-solving with measurable outcomes"
      },
      {
        category: "Collaboration",
        question: "How do you handle coordination conflicts between different engineering disciplines?",
        expectedAnswer: "Look for communication skills, conflict resolution, and understanding of cross-disciplinary workflows.",
        scoringRubric: "1-2: Avoids conflict | 3-4: Mediates effectively | 5: Proactively prevents issues"
      },
      {
        category: "Cultural Fit",
        question: "What type of work environment brings out your best performance?",
        expectedAnswer: "Match their preferences with your company culture.",
        scoringRubric: "1-2: Mismatch | 3-4: Partial fit | 5: Strong alignment with company values"
      },
      {
        category: "Leadership",
        question: `As a ${seniority}-level professional, how do you mentor or guide junior team members?`,
        expectedAnswer: "Assess leadership potential and willingness to develop others.",
        scoringRubric: "1-2: No experience | 3-4: Active mentoring | 5: Formal mentorship with proven outcomes"
      },
    ];
    
    setQuestions(mockQuestions);
    setIsGenerating(false);
  };

  const copyQuestion = (index: number, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
    toast({ title: "Question copied to clipboard" });
  };

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900" data-testid="text-interview-assistant-title">
            Interview Assistant
          </h1>
          <p className="text-gray-500 mt-1">Generate AI-powered interview questions and evaluation rubrics</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Card data-testid="card-question-generator">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-teal-600" />
                  Generate Questions
                </CardTitle>
                <CardDescription>
                  Provide details about the role to generate tailored interview questions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="role">Role / Position</Label>
                  <Input
                    id="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Senior MEP Engineer"
                    data-testid="input-role"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="seniority">Seniority Level</Label>
                  <Select value={seniority} onValueChange={setSeniority}>
                    <SelectTrigger data-testid="select-seniority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="junior">Junior (0-3 years)</SelectItem>
                      <SelectItem value="mid">Mid-Level (3-6 years)</SelectItem>
                      <SelectItem value="senior">Senior (6-10 years)</SelectItem>
                      <SelectItem value="lead">Lead (10+ years)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="skills">Skill Focus (optional)</Label>
                  <Input
                    id="skills"
                    value={skillFocus}
                    onChange={(e) => setSkillFocus(e.target.value)}
                    placeholder="e.g. Revit, HVAC Design"
                    data-testid="input-skill-focus"
                  />
                </div>

                <Button
                  className="w-full bg-teal-600 hover:bg-teal-700"
                  onClick={generateQuestions}
                  disabled={isGenerating}
                  data-testid="button-generate-questions"
                >
                  {isGenerating ? (
                    <>
                      <Sparkles className="h-4 w-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Generate Questions
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-base">Tips for Effective Interviews</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-gray-600">
                <div className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-500 flex-shrink-0 mt-0.5" />
                  <span>Use behavioral questions to assess past performance</span>
                </div>
                <div className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-500 flex-shrink-0 mt-0.5" />
                  <span>Score candidates consistently using the rubric</span>
                </div>
                <div className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-500 flex-shrink-0 mt-0.5" />
                  <span>Allow time for candidate questions</span>
                </div>
                <div className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-500 flex-shrink-0 mt-0.5" />
                  <span>Take notes during the interview</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            {questions.length === 0 ? (
              <Card className="h-full flex items-center justify-center min-h-[400px]">
                <CardContent className="text-center">
                  <HelpCircle className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">No questions generated yet</h3>
                  <p className="text-gray-400 max-w-md">
                    Fill in the role details and click "Generate Questions" to create AI-powered interview questions with evaluation rubrics.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4" data-testid="questions-list">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Generated Questions for {role}
                  </h2>
                  <Badge variant="outline" className="text-teal-600 border-teal-200">
                    {questions.length} questions
                  </Badge>
                </div>

                {questions.map((q, index) => (
                  <Card key={index} data-testid={`question-card-${index}`}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <Badge className="bg-teal-100 text-teal-700">{q.category}</Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => copyQuestion(index, q.question)}
                          data-testid={`button-copy-${index}`}
                        >
                          {copiedIndex === index ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>

                      <p className="text-lg font-medium text-gray-900 mb-4">{q.question}</p>

                      <div className="space-y-3 pt-4 border-t border-gray-100">
                        <div className="flex items-start gap-2">
                          <Target className="h-4 w-4 text-gray-400 mt-1 flex-shrink-0" />
                          <div>
                            <span className="text-sm font-medium text-gray-600">What to look for:</span>
                            <p className="text-sm text-gray-500">{q.expectedAnswer}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Lightbulb className="h-4 w-4 text-yellow-500 mt-1 flex-shrink-0" />
                          <div>
                            <span className="text-sm font-medium text-gray-600">Scoring rubric:</span>
                            <p className="text-sm text-gray-500">{q.scoringRubric}</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </EmployerLayout>
  );
}
