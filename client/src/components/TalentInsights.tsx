import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Activity, User, Zap, Clock, Link2 } from "lucide-react";

interface TalentInsight {
  userId: string;
  fullName: string;
  email: string;
  cultureArchetype: string | null;
  title: string | null;
  discipline: string | null;
  yearsExperience: number | null;
  activityInsight: {
    activityScore: number;
    engagementLevel: string;
    profileCompleteness: number;
    lastActivityDate: string | null;
    connectionPointsAnalyzed: number;
    summary: string | null;
    analysisDate: string;
  } | null;
}

function getEngagementColor(level: string) {
  switch (level) {
    case "high":
      return "bg-green-500";
    case "medium":
      return "bg-yellow-500";
    case "low":
      return "bg-orange-500";
    default:
      return "bg-gray-400";
  }
}

function getEngagementBadgeVariant(level: string): "default" | "secondary" | "destructive" | "outline" {
  switch (level) {
    case "high":
      return "default";
    case "medium":
      return "secondary";
    case "low":
      return "destructive";
    default:
      return "outline";
  }
}

export default function TalentInsights() {
  const { data: talents, isLoading, error } = useQuery<TalentInsight[]>({
    queryKey: ["/api/employer/talent-insights"],
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="h-5 w-5 mr-2 text-primary" />
            Talent Activity Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 border rounded-lg">
              <Skeleton className="h-5 w-40 mb-2" />
              <Skeleton className="h-4 w-32 mb-4" />
              <Skeleton className="h-3 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="h-5 w-5 mr-2 text-primary" />
            Talent Activity Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Unable to load talent insights</p>
        </CardContent>
      </Card>
    );
  }

  if (!talents || talents.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="h-5 w-5 mr-2 text-primary" />
            Talent Activity Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No talent profiles available yet</p>
        </CardContent>
      </Card>
    );
  }

  const sortedTalents = [...talents].sort((a, b) => {
    const scoreA = a.activityInsight?.activityScore || 0;
    const scoreB = b.activityInsight?.activityScore || 0;
    return scoreB - scoreA;
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Activity className="h-5 w-5 mr-2 text-primary" />
          Talent Activity Insights
        </CardTitle>
        <CardDescription>
          AI-analyzed activity from connection points (LinkedIn, GitHub, etc.)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {sortedTalents.map((talent) => (
          <div
            key={talent.userId}
            className="p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
            data-testid={`talent-insight-${talent.userId}`}
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium" data-testid={`text-name-${talent.userId}`}>
                    {talent.fullName}
                  </span>
                  {talent.activityInsight && (
                    <Badge variant={getEngagementBadgeVariant(talent.activityInsight.engagementLevel)}>
                      {talent.activityInsight.engagementLevel}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {talent.title || "No title"} 
                  {talent.discipline && ` • ${talent.discipline}`}
                  {talent.yearsExperience && ` • ${talent.yearsExperience} yrs exp`}
                </p>
              </div>
              {talent.cultureArchetype && (
                <Badge variant="outline" className="text-xs">
                  {talent.cultureArchetype}
                </Badge>
              )}
            </div>

            {talent.activityInsight ? (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-yellow-500" />
                    <span>Score: {talent.activityInsight.activityScore}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-blue-500" />
                    <span>{talent.activityInsight.connectionPointsAnalyzed} connections</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {talent.activityInsight.lastActivityDate
                        ? new Date(talent.activityInsight.lastActivityDate).toLocaleDateString()
                        : "No activity"}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Profile Completeness</span>
                    <span>{talent.activityInsight.profileCompleteness}%</span>
                  </div>
                  <Progress value={talent.activityInsight.profileCompleteness} className="h-2" />
                </div>

                {talent.activityInsight.summary && (
                  <p className="text-sm text-muted-foreground bg-muted/50 p-2 rounded">
                    {talent.activityInsight.summary}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                Activity analysis pending...
              </p>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
