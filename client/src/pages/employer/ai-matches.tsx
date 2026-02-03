import { useState } from "react";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Brain, Filter, Star, MapPin, Briefcase, ChevronRight, ChevronDown, Zap, Target, Users, Compass, Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import DaleelyChatbot from "@/components/employer/DaleelyChatbot";

const WEIGHT_LABELS = {
  technical_skills: { label: "Technical Skills", weight: 35, icon: Zap, color: "bg-blue-500" },
  experience_relevance: { label: "Experience", weight: 30, icon: Briefcase, color: "bg-green-500" },
  culture_fit: { label: "Culture Fit", weight: 25, icon: Users, color: "bg-purple-500" },
  career_goals: { label: "Career Goals", weight: 10, icon: Compass, color: "bg-orange-500" },
};

interface ScoreBreakdown {
  technical_skills: { score: number; justification: string };
  experience_relevance: { score: number; justification: string };
  culture_fit: { score: number; justification: string };
  career_goals: { score: number; justification: string };
}

interface MatchResult {
  candidateId: string;
  candidateName: string;
  profileId: string;
  totalScore: number;
  scoreBreakdown: ScoreBreakdown;
  matchedAt: string;
}

export default function AIMatches() {
  const [minSkillMatch, setMinSkillMatch] = useState([70]);
  const [selectedJob, setSelectedJob] = useState("");
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: jobsData } = useQuery({
    queryKey: ['/api/employer/jobs'],
  });

  const jobs = Array.isArray(jobsData) ? jobsData : [];

  const [aiMatches, setAiMatches] = useState<MatchResult[]>([]);

  const evaluateMutation = useMutation({
    mutationFn: async (jobId: string) => {
      return apiRequest('POST', '/api/employer/matches/evaluate', { 
        jobId, 
        topN: 10 
      });
    },
    onSuccess: (data: any) => {
      setAiMatches(data.matches || []);
      toast({ 
        title: "AI Evaluation Complete", 
        description: `Evaluated ${data.totalEvaluated} candidates using weighted scoring` 
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "Evaluation Failed", 
        description: error.message || "Failed to run AI matching",
        variant: "destructive"
      });
    }
  });

  const handleRunEvaluation = () => {
    if (!selectedJob) {
      toast({ title: "Please select a job position first", variant: "destructive" });
      return;
    }
    evaluateMutation.mutate(selectedJob);
  };

  const mockCandidates = [
    {
      candidateId: "1",
      candidateName: "Ahmed Al-Rashid",
      profileId: "p1",
      totalScore: 87.5,
      scoreBreakdown: {
        technical_skills: { score: 92, justification: "Strong Revit MEP and AutoCAD expertise with verified BIM 360 certification. 8 years of hands-on HVAC design experience matches senior role requirements." },
        experience_relevance: { score: 88, justification: "Extensive experience with commercial and residential MEP projects. Previous BIM Coordinator role directly relevant to position requirements." },
        culture_fit: { score: 82, justification: "Collaborative work style aligns with team-oriented culture. Hybrid work preference matches company policy." },
        career_goals: { score: 78, justification: "Seeking senior technical role aligns with position. Long-term interest in BIM management shows growth potential." },
      },
      matchedAt: new Date().toISOString(),
    },
    {
      candidateId: "2",
      candidateName: "Sara Mohammed",
      profileId: "p2",
      totalScore: 84.3,
      scoreBreakdown: {
        technical_skills: { score: 88, justification: "Expert in Navisworks and clash detection. Strong Dynamo scripting skills for automation. BIM 360 certified." },
        experience_relevance: { score: 82, justification: "5 years focused on large infrastructure projects. Experience with multi-disciplinary coordination is valuable." },
        culture_fit: { score: 90, justification: "Excellent communication skills noted in references. Previous team lead experience shows collaborative nature." },
        career_goals: { score: 72, justification: "Interested in project management path. Role offers coordination experience but may not fully align with management aspirations." },
      },
      matchedAt: new Date().toISOString(),
    },
  ];

  const displayMatches = aiMatches.length > 0 ? aiMatches : mockCandidates;
  const filteredMatches = displayMatches.filter(m => m.totalScore >= minSkillMatch[0]);

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-600";
    if (score >= 75) return "text-teal-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBadgeColor = (score: number) => {
    if (score >= 90) return "bg-green-100 text-green-700";
    if (score >= 75) return "bg-teal-100 text-teal-700";
    if (score >= 60) return "bg-yellow-100 text-yellow-700";
    return "bg-red-100 text-red-700";
  };

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-ai-matches-title">
              AI Candidate Matches
            </h1>
            <p className="text-gray-500 mt-1">LLM-powered candidate evaluation with weighted scoring</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-teal-600 bg-teal-50 px-3 py-1.5 rounded-full">
              <Brain className="h-4 w-4" />
              <span className="text-sm font-medium">Powered by Gemini AI</span>
            </div>
          </div>
        </div>

        <Card className="mb-6 border-teal-200 bg-gradient-to-r from-teal-50 to-white" data-testid="card-weights">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="h-5 w-5 text-teal-600" />
              Matching Weights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(WEIGHT_LABELS).map(([key, { label, weight, icon: Icon, color }]) => (
                <div key={key} className="flex items-center gap-3 p-3 bg-white rounded-lg border">
                  <div className={`p-2 rounded-lg ${color} bg-opacity-10`}>
                    <Icon className={`h-4 w-4 ${color.replace('bg-', 'text-')}`} />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-700">{label}</div>
                    <div className="text-lg font-bold text-gray-900">{weight}%</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6" data-testid="card-filters">
          <CardContent className="p-4">
            <div className="flex items-center gap-6 flex-wrap">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-400" />
                <span className="text-sm font-medium text-gray-600">Evaluate:</span>
              </div>
              
              <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div className="space-y-1">
                  <label className="text-xs text-gray-500">Select Job Position</label>
                  <Select value={selectedJob} onValueChange={setSelectedJob}>
                    <SelectTrigger data-testid="filter-job">
                      <SelectValue placeholder="Choose a job..." />
                    </SelectTrigger>
                    <SelectContent>
                      {jobs.length > 0 ? jobs.map((job: any) => (
                        <SelectItem key={job.id} value={job.id}>{job.title}</SelectItem>
                      )) : (
                        <>
                          <SelectItem value="demo-1">Senior MEP Engineer</SelectItem>
                          <SelectItem value="demo-2">BIM Coordinator</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-gray-500">Min Match Score: {minSkillMatch}%</label>
                  <Slider
                    value={minSkillMatch}
                    onValueChange={setMinSkillMatch}
                    max={100}
                    min={50}
                    step={5}
                    className="mt-2"
                    data-testid="filter-skill-match"
                  />
                </div>

                <div className="md:col-span-2 flex gap-2">
                  <Button 
                    onClick={handleRunEvaluation}
                    disabled={!selectedJob || evaluateMutation.isPending}
                    className="bg-teal-600 hover:bg-teal-700 flex-1"
                    data-testid="button-run-evaluation"
                  >
                    {evaluateMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Evaluating Candidates...
                      </>
                    ) : (
                      <>
                        <Brain className="h-4 w-4 mr-2" />
                        Run AI Evaluation
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm text-gray-500">
            {aiMatches.length > 0 ? `Showing ${filteredMatches.length} evaluated candidates` : `Showing ${filteredMatches.length} sample candidates (run evaluation for real results)`}
          </span>
          {aiMatches.length > 0 && (
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              Live AI Results
            </Badge>
          )}
        </div>

        <div className="grid gap-4">
          {filteredMatches.map((match, index) => (
            <Collapsible 
              key={match.candidateId}
              open={expandedCard === match.candidateId}
              onOpenChange={(open) => setExpandedCard(open ? match.candidateId : null)}
            >
              <Card className="hover:shadow-lg transition-shadow" data-testid={`card-candidate-${match.candidateId}`}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-6">
                    <div className="relative">
                      <Avatar className="h-16 w-16">
                        <AvatarFallback className="bg-teal-100 text-teal-700 text-xl font-semibold">
                          {match.candidateName.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute -top-1 -right-1 bg-teal-600 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">
                        #{index + 1}
                      </div>
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{match.candidateName}</h3>
                        <Badge className={getScoreBadgeColor(match.totalScore)}>
                          <Star className="h-3 w-3 mr-1" />
                          {match.totalScore.toFixed(1)}% Match
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        {Object.entries(WEIGHT_LABELS).map(([key, { label, icon: Icon, color }]) => {
                          const score = match.scoreBreakdown[key as keyof ScoreBreakdown]?.score || 0;
                          return (
                            <div key={key} className="flex items-center gap-2">
                              <Icon className={`h-4 w-4 ${color.replace('bg-', 'text-')}`} />
                              <span className="text-sm text-gray-600">{label}:</span>
                              <span className={`font-semibold ${getScoreColor(score)}`}>{score}</span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-4">
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-teal-600 hover:text-teal-700" data-testid={`button-details-${match.candidateId}`}>
                            {expandedCard === match.candidateId ? (
                              <>
                                <ChevronDown className="h-4 w-4 mr-1" />
                                Hide AI Analysis
                              </>
                            ) : (
                              <>
                                <ChevronRight className="h-4 w-4 mr-1" />
                                View AI Analysis
                              </>
                            )}
                          </Button>
                        </CollapsibleTrigger>
                        <Button variant="outline" size="sm" data-testid={`button-profile-${match.candidateId}`}>
                          View Full Profile
                        </Button>
                        <Button size="sm" className="bg-teal-600 hover:bg-teal-700" data-testid={`button-shortlist-${match.candidateId}`}>
                          Add to Pipeline
                        </Button>
                      </div>
                    </div>
                  </div>

                  <CollapsibleContent>
                    <div className="mt-6 pt-6 border-t border-gray-100">
                      <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Brain className="h-4 w-4 text-teal-600" />
                        AI Justification Breakdown
                      </h4>
                      <div className="grid gap-4">
                        {Object.entries(WEIGHT_LABELS).map(([key, { label, weight, icon: Icon, color }]) => {
                          const dimension = match.scoreBreakdown[key as keyof ScoreBreakdown];
                          if (!dimension) return null;
                          return (
                            <div key={key} className="bg-gray-50 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <Icon className={`h-4 w-4 ${color.replace('bg-', 'text-')}`} />
                                  <span className="font-medium text-gray-700">{label}</span>
                                  <Badge variant="outline" className="text-xs">{weight}% weight</Badge>
                                </div>
                                <span className={`text-lg font-bold ${getScoreColor(dimension.score)}`}>
                                  {dimension.score}/100
                                </span>
                              </div>
                              <Progress value={dimension.score} className="h-2 mb-2" />
                              <p className="text-sm text-gray-600">{dimension.justification}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </CollapsibleContent>
                </CardContent>
              </Card>
            </Collapsible>
          ))}
        </div>

        {filteredMatches.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <Brain className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No matches found</h3>
              <p className="text-gray-500 mb-4">Try lowering the minimum match score or select a different job position</p>
              <Button onClick={() => setMinSkillMatch([50])} variant="outline">
                Reset Filters
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
      <DaleelyChatbot currentPage="AI Matches" />
    </EmployerLayout>
  );
}
