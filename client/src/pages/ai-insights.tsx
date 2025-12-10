import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  ArrowLeft, Loader2, TrendingUp, Target, Lightbulb, AlertTriangle,
  CheckCircle2, ArrowRight, Sparkles, Brain, BarChart3, Rocket
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface AIInsightsPageProps {
  user: any;
  profile: any;
}

export default function AIInsightsPage({ user, profile }: AIInsightsPageProps) {
  const { data: insights, isLoading } = useQuery<any>({
    queryKey: [`/api/ai/insights/${profile?.id}`],
    enabled: !!profile?.id,
  });

  const skillGapMutation = useMutation({
    mutationFn: async (targetRole: string) => {
      const response = await apiRequest("POST", "/api/ai/skill-gap", {
        userId: user?.id,
        profileId: profile?.id,
        targetRole,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/ai/insights/${profile?.id}`] });
    },
  });

  const getInsightIcon = (type: string) => {
    switch (type) {
      case "strength": return <TrendingUp className="h-5 w-5 text-green-500" />;
      case "opportunity": return <Target className="h-5 w-5 text-teal-500" />;
      case "trend": return <Lightbulb className="h-5 w-5 text-yellow-500" />;
      case "match": return <Sparkles className="h-5 w-5 text-blue-500" />;
      case "warning": return <AlertTriangle className="h-5 w-5 text-orange-500" />;
      default: return <Brain className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getInsightBg = (type: string) => {
    switch (type) {
      case "strength": return "bg-green-50 border-green-200";
      case "opportunity": return "bg-teal-50 border-teal-200";
      case "trend": return "bg-yellow-50 border-yellow-200";
      case "match": return "bg-blue-50 border-blue-200";
      case "warning": return "bg-orange-50 border-orange-200";
      default: return "bg-muted";
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        </div>
      </div>
    );
  }

  const targetRoles = ["BIM Manager", "MEP Engineer", "Structural Engineer", "BIM Director"];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Brain className="h-8 w-8 text-teal-600" />
            AI-Powered Insights
          </h1>
          <p className="text-muted-foreground mt-1">
            Personalized recommendations based on your career digital twin
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-teal-600" />
                Personalized Insights
              </CardTitle>
              <CardDescription>
                AI-generated recommendations based on your profile and market trends
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {insights?.insights?.map((insight: any, index: number) => (
                  <div
                    key={index}
                    className={`p-4 rounded-lg border ${getInsightBg(insight.type)}`}
                    data-testid={`insight-${insight.type}-${index}`}
                  >
                    <div className="flex items-start gap-3">
                      {getInsightIcon(insight.type)}
                      <div className="flex-1">
                        <h4 className="font-semibold">{insight.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          {insight.description}
                        </p>
                        {insight.actionable && insight.action && (
                          <Link href={insight.action.route}>
                            <Button variant="link" className="px-0 mt-2 h-auto" data-testid={`button-insight-action-${index}`}>
                              {insight.action.label}
                              <ArrowRight className="h-4 w-4 ml-1" />
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                )) || (
                  <div className="text-center py-8 text-muted-foreground">
                    <Brain className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No insights available yet</p>
                    <p className="text-sm mt-1">Complete your profile to get personalized recommendations</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-teal-600" />
                Skill Gap Analysis
              </CardTitle>
              <CardDescription>
                Analyze your skills against target roles to identify growth opportunities
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Select a target role to analyze your skill gaps:
                </p>
                <div className="flex flex-wrap gap-2">
                  {targetRoles.map((role) => (
                    <Button
                      key={role}
                      variant="outline"
                      onClick={() => skillGapMutation.mutate(role)}
                      disabled={skillGapMutation.isPending}
                      data-testid={`button-analyze-${role.toLowerCase().replace(/\s/g, "-")}`}
                    >
                      {skillGapMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <BarChart3 className="h-4 w-4 mr-2" />
                      )}
                      {role}
                    </Button>
                  ))}
                </div>

                {skillGapMutation.data?.analysis && (
                  <div className="mt-6 p-4 bg-muted rounded-lg">
                    <h4 className="font-semibold mb-4">
                      Analysis for {skillGapMutation.data.analysis.targetRole}
                    </h4>
                    
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm">Role Readiness</span>
                        <span className="font-semibold">
                          {skillGapMutation.data.analysis.readinessPercentage}%
                        </span>
                      </div>
                      <Progress value={skillGapMutation.data.analysis.readinessPercentage} />
                    </div>

                    {skillGapMutation.data.analysis.gapSkills?.length > 0 && (
                      <div className="mb-4">
                        <h5 className="text-sm font-medium mb-2">Skills to Develop:</h5>
                        <div className="flex flex-wrap gap-2">
                          {skillGapMutation.data.analysis.gapSkills.map((skill: string, i: number) => (
                            <Badge key={i} variant="secondary">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {skillGapMutation.data.analysis.recommendations?.length > 0 && (
                      <div>
                        <h5 className="text-sm font-medium mb-2">Recommended Learning:</h5>
                        <ul className="space-y-2">
                          {skillGapMutation.data.analysis.recommendations.slice(0, 3).map((rec: any, i: number) => (
                            <li key={i} className="flex items-center gap-2 text-sm">
                              <CheckCircle2 className={`h-4 w-4 ${rec.priority === "high" ? "text-red-500" : "text-yellow-500"}`} />
                              <span>{rec.skill}</span>
                              <Badge variant="outline" className="text-xs">
                                {rec.priority}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <p className="text-sm text-muted-foreground mt-4">
                      Estimated time to close gaps: ~{skillGapMutation.data.analysis.estimatedTimeMonths} months
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Rocket className="h-4 w-4" />
                Readiness Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center">
                <div className="relative w-32 h-32">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      className="text-muted"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      strokeDasharray={`${(insights?.readinessScore || 0) * 3.52} 352`}
                      className="text-teal-600"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-3xl font-bold">{insights?.readinessScore || 0}%</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mt-4 text-center">
                  Your overall job market readiness based on skills, experience, and profile completeness
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href="/talent/matched-positions" className="block">
                <Button variant="outline" className="w-full justify-start" data-testid="button-view-matches">
                  <Sparkles className="h-4 w-4 mr-2" />
                  View Job Matches
                </Button>
              </Link>
              <Link href="/" className="block">
                <Button variant="outline" className="w-full justify-start" data-testid="button-update-profile">
                  <Target className="h-4 w-4 mr-2" />
                  Update Profile
                </Button>
              </Link>
              <Link href="/talent/courses" className="block">
                <Button variant="outline" className="w-full justify-start" data-testid="button-browse-courses">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Browse Courses
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Market Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">BIM Professionals</span>
                  <Badge className="bg-green-100 text-green-700">+15% demand</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Python + Revit</span>
                  <Badge className="bg-green-100 text-green-700">+25% salary</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">MEP Engineers</span>
                  <Badge className="bg-blue-100 text-blue-700">High demand</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Remote AEC roles</span>
                  <Badge className="bg-yellow-100 text-yellow-700">Growing</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
