import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Shield, CheckCircle2, Award, Calendar, Fingerprint,
  Target, BarChart3, Star, AlertCircle
} from "lucide-react";
import daleelLogoBlack from "@assets/black_logo_with_tagline_1772068844992.png";

const BADGE_CONFIG: Record<string, { color: string; bgColor: string; icon: any; borderColor: string }> = {
  "Verified Exposure": { color: "text-blue-700", bgColor: "bg-blue-50", icon: Shield, borderColor: "border-blue-200" },
  "Applied Competency": { color: "text-emerald-700", bgColor: "bg-emerald-50", icon: Award, borderColor: "border-emerald-200" },
  "Advanced Validation": { color: "text-purple-700", bgColor: "bg-purple-50", icon: Star, borderColor: "border-purple-200" },
};

const CONFIDENCE_CONFIG: Record<string, { color: string; bg: string }> = {
  "Low": { color: "text-amber-700", bg: "bg-amber-50" },
  "Medium": { color: "text-blue-700", bg: "bg-blue-50" },
  "High": { color: "text-emerald-700", bg: "bg-emerald-50" },
};

export default function VerifyBadge() {
  const params = useParams<{ token: string }>();

  const { data, isLoading, error } = useQuery<any>({
    queryKey: ["/api/public/verify", params.token],
    queryFn: async () => {
      const res = await fetch(`/api/public/verify/${params.token}`);
      if (!res.ok) {
        if (res.status === 404) throw new Error("Verification not found");
        if (res.status === 403) throw new Error("This verification is not public");
        throw new Error("Failed to load verification");
      }
      return res.json();
    },
    enabled: !!params.token,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center">
        <Card className="w-full max-w-lg border-0 shadow-lg">
          <CardContent className="p-8 space-y-4">
            <Skeleton className="h-8 w-48 mx-auto" />
            <Skeleton className="h-4 w-64 mx-auto" />
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center">
        <Card className="w-full max-w-lg border-0 shadow-lg">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-slate-900 mb-2">Verification Not Found</h2>
            <p className="text-slate-500">{(error as Error).message}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const badge = data;
  const badgeStyle = BADGE_CONFIG[badge.badge_level] || BADGE_CONFIG["Verified Exposure"];
  const confidenceStyle = CONFIDENCE_CONFIG[badge.confidence_band] || CONFIDENCE_CONFIG["Low"];
  const BadgeIcon = badgeStyle.icon;
  const skills = Array.isArray(badge.validated_skill_areas) ? badge.validated_skill_areas :
                  Array.isArray(badge.skills_assessed) ? badge.skills_assessed : [];
  const skillScores = typeof badge.skill_scores === "object" && badge.skill_scores ? badge.skill_scores : {};

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-4">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-3 bg-white rounded-full px-5 py-2.5 shadow-sm border border-slate-100 mb-4">
            <img src={daleelLogoBlack} alt="Daleel.ai" className="h-5 object-contain" />
            <div className="w-px h-4 bg-slate-200" />
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-semibold text-emerald-700">Verified</span>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Capability Verification
          </h1>
        </div>

        <Card className={`border ${badgeStyle.borderColor} shadow-lg`}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-6">
              <div className={`w-16 h-16 rounded-2xl ${badgeStyle.bgColor} flex items-center justify-center`}>
                <BadgeIcon className={`w-8 h-8 ${badgeStyle.color}`} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">{badge.candidate_name || "Candidate"}</h2>
                <Badge className={`${badgeStyle.bgColor} ${badgeStyle.color} border-0 mt-1`}>
                  {badge.badge_level}
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-slate-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Target className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-500 uppercase">Role Alignment</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{badge.role_alignment || badge.role_template || "General"}</p>
              </div>

              <div className="bg-slate-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <BarChart3 className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-500 uppercase">Overall Score</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{badge.overall_score?.toFixed(1) || "N/A"}%</p>
              </div>

              <div className="bg-slate-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Shield className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-500 uppercase">Confidence</span>
                </div>
                <Badge className={`${confidenceStyle.bg} ${confidenceStyle.color} border-0`}>
                  {badge.confidence_band}
                </Badge>
              </div>

              <div className="bg-slate-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-500 uppercase">Assessed</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {badge.assessment_date ? new Date(badge.assessment_date).toLocaleDateString() : "N/A"}
                </p>
              </div>
            </div>

            {skills.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Validated Skill Areas</h3>
                <div className="space-y-2">
                  {skills.map((skill: string) => {
                    const score = skillScores[skill];
                    const pct = typeof score === "number" ? score : 0;
                    return (
                      <div key={skill} className="flex items-center gap-3">
                        <span className="text-sm text-slate-600 w-32 truncate">{skill}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-teal-500 to-emerald-500 h-2 rounded-full transition-all"
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-500 w-10 text-right">{pct.toFixed(0)}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Fingerprint className="w-3 h-3" />
                <span>Verification ID: {badge.verification_id || params.token?.slice(0, 12)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-slate-400 mt-4">
          This verification confirms the candidate completed a structured capability assessment.
          It does not rank candidates against others or predict job performance.
        </p>
      </div>
    </div>
  );
}
