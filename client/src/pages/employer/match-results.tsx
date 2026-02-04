import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Users, Target, Briefcase, CheckCircle, AlertTriangle,
  ChevronRight, Star, Sparkles, BarChart3, User
} from "lucide-react";
import { Link } from "wouter";

interface MatchResult {
  id: string;
  candidateId: string;
  candidateName: string;
  roleTitle: string;
  matchScore: number;
  skillScore: number;
  experienceScore: number;
  cultureScore: number;
  constraintsScore: number;
  signalInterpretations: {
    skill: {
      score: number;
      signals: string[];
      strengths: string[];
      gaps: string[];
    };
    experience: {
      score: number;
      signals: string[];
      highlights: string[];
    };
    culture: {
      score: number;
      signals: string[];
      alignment: string[];
    };
    constraints: {
      score: number;
      satisfied: string[];
      conflicts: string[];
    };
  };
  recommendation: "strong_yes" | "yes" | "maybe" | "no";
}

export default function MatchResults() {
  const [selectedMatch, setSelectedMatch] = useState<MatchResult | null>(null);

  const { data, isLoading } = useQuery<{ matches: MatchResult[] }>({
    queryKey: ["/api/v2/matches"],
  });

  const matches = data?.matches || [];

  const getRecommendationColor = (rec: string) => {
    switch (rec) {
      case "strong_yes": return "bg-green-100 text-green-800 border-green-200";
      case "yes": return "bg-teal-100 text-teal-800 border-teal-200";
      case "maybe": return "bg-amber-100 text-amber-800 border-amber-200";
      case "no": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getRecommendationLabel = (rec: string) => {
    switch (rec) {
      case "strong_yes": return "Strong Match";
      case "yes": return "Good Match";
      case "maybe": return "Potential Match";
      case "no": return "Not Recommended";
      default: return rec;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
              <BarChart3 className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-gray-900">Match Results</h1>
              <p className="text-sm text-gray-500">AI-powered candidate matching with signal interpretations</p>
            </div>
          </div>
          <Link href="/employer/edt-builder">
            <Button variant="outline">Edit Role</Button>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {matches.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="h-8 w-8 text-gray-400" />
              </div>
              <h2 className="text-xl font-semibold mb-2">No matches yet</h2>
              <p className="text-gray-500 mb-6">
                Define your role reality to start finding matched candidates.
              </p>
              <Link href="/employer/edt-builder">
                <Button>Create Role Reality</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-4">
              <h2 className="font-semibold text-gray-900">Matched Candidates</h2>
              {matches.map((match) => (
                <Card 
                  key={match.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    selectedMatch?.id === match.id ? "ring-2 ring-teal-500" : ""
                  }`}
                  onClick={() => setSelectedMatch(match)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-gray-500" />
                        </div>
                        <div>
                          <div className="font-medium">{match.candidateName}</div>
                          <div className="text-sm text-gray-500">{match.roleTitle}</div>
                        </div>
                      </div>
                      <Badge className={getRecommendationColor(match.recommendation)}>
                        {getRecommendationLabel(match.recommendation)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <Progress value={match.matchScore * 100} className="h-2" />
                      </div>
                      <span className="text-sm font-medium text-gray-700">
                        {Math.round(match.matchScore * 100)}%
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="lg:col-span-2">
              {selectedMatch ? (
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle>{selectedMatch.candidateName}</CardTitle>
                          <CardDescription>{selectedMatch.roleTitle}</CardDescription>
                        </div>
                        <div className="text-right">
                          <div className="text-3xl font-bold text-teal-600">
                            {Math.round(selectedMatch.matchScore * 100)}%
                          </div>
                          <Badge className={getRecommendationColor(selectedMatch.recommendation)}>
                            {getRecommendationLabel(selectedMatch.recommendation)}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-4 gap-4 mb-6">
                        <div className="text-center p-3 bg-gray-50 rounded-lg">
                          <div className="text-lg font-semibold text-gray-900">
                            {Math.round(selectedMatch.skillScore * 100)}%
                          </div>
                          <div className="text-xs text-gray-500">Skills</div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded-lg">
                          <div className="text-lg font-semibold text-gray-900">
                            {Math.round(selectedMatch.experienceScore * 100)}%
                          </div>
                          <div className="text-xs text-gray-500">Experience</div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded-lg">
                          <div className="text-lg font-semibold text-gray-900">
                            {Math.round(selectedMatch.cultureScore * 100)}%
                          </div>
                          <div className="text-xs text-gray-500">Culture</div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded-lg">
                          <div className="text-lg font-semibold text-gray-900">
                            {Math.round(selectedMatch.constraintsScore * 100)}%
                          </div>
                          <div className="text-xs text-gray-500">Fit</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Target className="h-5 w-5 text-teal-600" />
                        Skills Analysis
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedMatch.signalInterpretations.skill.strengths.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span className="font-medium text-sm">Strengths</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {selectedMatch.signalInterpretations.skill.strengths.map((s, i) => (
                              <Badge key={i} variant="secondary" className="bg-green-50 text-green-700">
                                {s}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {selectedMatch.signalInterpretations.skill.gaps.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className="h-4 w-4 text-amber-500" />
                            <span className="font-medium text-sm">Areas to Develop</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {selectedMatch.signalInterpretations.skill.gaps.map((g, i) => (
                              <Badge key={i} variant="secondary" className="bg-amber-50 text-amber-700">
                                {g}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Briefcase className="h-5 w-5 text-blue-600" />
                        Experience Highlights
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {selectedMatch.signalInterpretations.experience.highlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Star className="h-4 w-4 text-amber-500 mt-0.5" />
                            <span className="text-sm">{h}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-purple-600" />
                        Culture Alignment
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {selectedMatch.signalInterpretations.culture.alignment.map((a, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
                            <span className="text-sm">{a}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  {selectedMatch.signalInterpretations.constraints.conflicts.length > 0 && (
                    <Card className="border-amber-200 bg-amber-50">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-amber-800">
                          <AlertTriangle className="h-5 w-5" />
                          Potential Conflicts
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2">
                          {selectedMatch.signalInterpretations.constraints.conflicts.map((c, i) => (
                            <li key={i} className="text-sm text-amber-700">{c}</li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}

                  <div className="flex gap-4">
                    <Button className="flex-1">
                      Add to Pipeline
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                    <Button variant="outline" className="flex-1">
                      Schedule Interview
                    </Button>
                  </div>
                </div>
              ) : (
                <Card className="h-full flex items-center justify-center text-center">
                  <CardContent className="py-12">
                    <Sparkles className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="font-semibold text-gray-900 mb-2">Select a Match</h3>
                    <p className="text-gray-500">
                      Click on a candidate to see detailed match analysis
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
