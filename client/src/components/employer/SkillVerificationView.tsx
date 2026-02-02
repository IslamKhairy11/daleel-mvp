import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Shield, TrendingUp, TrendingDown, Minus, Award, Clock, FileText, User } from "lucide-react";

interface SkillScore {
  id: number;
  skillId: string;
  skillName: string;
  skillCategory: string;
  overallScore: number;
  confidenceLevel: string;
  scenarioScore: number | null;
  evidenceScore: number | null;
  selfReportScore: number | null;
  benchmarkComparison: {
    role: string;
    percentile: number;
    trend: "above" | "below" | "at";
    benchmarkScore: number;
  } | null;
  verifiedAt: string;
  expiresAt: string;
}

interface SkillVerificationViewProps {
  profileId: string;
  compact?: boolean;
}

export function SkillVerificationView({ profileId, compact = false }: SkillVerificationViewProps) {
  const { data: skillScores, isLoading } = useQuery<SkillScore[]>({
    queryKey: ['/api/employer/talent', profileId, 'skills'],
    queryFn: async () => {
      const response = await fetch(`/api/employer/talent/${profileId}/skills`);
      if (!response.ok) throw new Error("Failed to fetch skill scores");
      return response.json();
    },
    enabled: !!profileId,
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-2">
        <div className="h-4 bg-gray-200 rounded w-24"></div>
        <div className="h-8 bg-gray-200 rounded w-full"></div>
      </div>
    );
  }

  if (!skillScores || skillScores.length === 0) {
    return compact ? null : (
      <Card className="border-dashed">
        <CardContent className="py-6 text-center text-muted-foreground">
          <Shield className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>No verified skills yet</p>
        </CardContent>
      </Card>
    );
  }

  const getConfidenceBadgeColor = (level: string) => {
    switch (level) {
      case "high": return "bg-green-100 text-green-800 border-green-300";
      case "medium": return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "low": return "bg-orange-100 text-orange-800 border-orange-300";
      default: return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "above": return <TrendingUp className="h-3 w-3 text-green-600" />;
      case "below": return <TrendingDown className="h-3 w-3 text-red-600" />;
      default: return <Minus className="h-3 w-3 text-gray-600" />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-orange-600";
  };

  if (compact) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {skillScores.slice(0, 3).map((skill) => (
          <TooltipProvider key={skill.id}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge 
                  variant="outline" 
                  className={`gap-1 ${getConfidenceBadgeColor(skill.confidenceLevel)}`}
                >
                  <Shield className="h-3 w-3" />
                  {skill.skillName}
                  <span className="font-bold">{Math.round(skill.overallScore)}</span>
                </Badge>
              </TooltipTrigger>
              <TooltipContent className="p-3 max-w-xs">
                <div className="space-y-2">
                  <div className="font-semibold">{skill.skillName}</div>
                  <div className="text-sm">
                    Score: <span className={getScoreColor(skill.overallScore)}>{Math.round(skill.overallScore)}/100</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Confidence: {skill.confidenceLevel}
                  </div>
                  {skill.benchmarkComparison && (
                    <div className="text-xs flex items-center gap-1">
                      {getTrendIcon(skill.benchmarkComparison.trend)}
                      {skill.benchmarkComparison.percentile}th percentile for {skill.benchmarkComparison.role}
                    </div>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ))}
        {skillScores.length > 3 && (
          <Badge variant="secondary">+{skillScores.length - 3} more</Badge>
        )}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Shield className="h-5 w-5 text-teal-600" />
          Verified Skills
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {skillScores.map((skill) => (
          <div key={skill.id} className="border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-teal-600" />
                <span className="font-semibold">{skill.skillName}</span>
                <Badge variant="outline" className="text-xs">
                  {skill.skillCategory}
                </Badge>
              </div>
              <Badge className={getConfidenceBadgeColor(skill.confidenceLevel)}>
                {skill.confidenceLevel} confidence
              </Badge>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="flex justify-between text-sm mb-1">
                  <span>Overall Score</span>
                  <span className={`font-bold ${getScoreColor(skill.overallScore)}`}>
                    {Math.round(skill.overallScore)}/100
                  </span>
                </div>
                <Progress value={skill.overallScore} className="h-2" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="text-center p-2 bg-blue-50 rounded">
                <div className="text-muted-foreground flex items-center justify-center gap-1">
                  <FileText className="h-3 w-3" />
                  Scenario
                </div>
                <div className="font-semibold">
                  {skill.scenarioScore !== null ? `${Math.round(skill.scenarioScore)}` : "—"}
                </div>
              </div>
              <div className="text-center p-2 bg-green-50 rounded">
                <div className="text-muted-foreground flex items-center justify-center gap-1">
                  <Award className="h-3 w-3" />
                  Evidence
                </div>
                <div className="font-semibold">
                  {skill.evidenceScore !== null ? `${Math.round(skill.evidenceScore)}` : "—"}
                </div>
              </div>
              <div className="text-center p-2 bg-purple-50 rounded">
                <div className="text-muted-foreground flex items-center justify-center gap-1">
                  <User className="h-3 w-3" />
                  Self-Report
                </div>
                <div className="font-semibold">
                  {skill.selfReportScore !== null ? `${Math.round(skill.selfReportScore)}` : "—"}
                </div>
              </div>
            </div>

            {skill.benchmarkComparison && (
              <div className="flex items-center justify-between text-sm bg-gray-50 p-2 rounded">
                <span className="text-muted-foreground">Compared to {skill.benchmarkComparison.role}</span>
                <div className="flex items-center gap-2">
                  {getTrendIcon(skill.benchmarkComparison.trend)}
                  <span className="font-medium">
                    {skill.benchmarkComparison.percentile}th percentile
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Verified {new Date(skill.verifiedAt).toLocaleDateString()}
              </div>
              <div>
                Expires {new Date(skill.expiresAt).toLocaleDateString()}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function VerifiedSkillsBadges({ profileId }: { profileId: string }) {
  return <SkillVerificationView profileId={profileId} compact={true} />;
}
