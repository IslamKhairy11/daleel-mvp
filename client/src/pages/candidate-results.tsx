import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Trophy, Target, Brain, TrendingUp, Star,
  CheckCircle2, ArrowRight, Sparkles, Home,
  GraduationCap, Compass, BookOpen, Rocket, Lightbulb, MapPin,
  Download, FileText, Loader2, Linkedin, BarChart3, AlertTriangle,
  Gauge, Zap, Shield, Eye, Award, ExternalLink, Copy
} from "lucide-react";

function RadarChart({ values }: { values: { label: string; value: number }[] }) {
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const r = 100;
  const levels = 4;
  const n = values.length;

  const getPoint = (i: number, radius: number) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
  };

  const gridPolygons = Array.from({ length: levels }, (_, l) => {
    const lr = (r * (l + 1)) / levels;
    return Array.from({ length: n }, (_, i) => getPoint(i, lr))
      .map((p) => `${p.x},${p.y}`)
      .join(" ");
  });

  const dataPoints = values.map((v, i) => getPoint(i, (v.value / 100) * r));
  const dataPolygon = dataPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[320px] mx-auto">
      {gridPolygons.map((pts, i) => (
        <polygon key={i} points={pts} fill="none" stroke="#e2e8f0" strokeWidth="1" />
      ))}
      {values.map((_, i) => {
        const p = getPoint(i, r);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#e2e8f0" strokeWidth="1" />;
      })}
      <polygon points={dataPolygon} fill="url(#resultGradient)" stroke="url(#resultStroke)" strokeWidth="2.5" />
      <defs>
        <linearGradient id="resultGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(139,92,246,0.15)" />
          <stop offset="100%" stopColor="rgba(16,185,129,0.15)" />
        </linearGradient>
        <linearGradient id="resultStroke" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
      </defs>
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="6" fill="white" stroke="#8b5cf6" strokeWidth="2.5" />
      ))}
      {values.map((v, i) => {
        const p = getPoint(i, r + 28);
        return (
          <g key={i}>
            <text x={p.x} y={p.y - 6} textAnchor="middle" dominantBaseline="middle" className="text-[11px] font-medium fill-slate-500">
              {v.label}
            </text>
            <text x={p.x} y={p.y + 8} textAnchor="middle" dominantBaseline="middle" className="text-[12px] font-bold fill-slate-700">
              {v.value.toFixed(0)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function PercentileBar({ value }: { value: number }) {
  const color = value >= 75 ? "from-emerald-500 to-teal-500" : value >= 50 ? "from-blue-500 to-indigo-500" : "from-amber-500 to-orange-500";
  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-slate-400">0th</span>
        <span className="text-xs text-slate-400">100th</span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-3 relative">
        <div className={`bg-gradient-to-r ${color} h-3 rounded-full transition-all duration-1000`} style={{ width: `${Math.min(value, 100)}%` }} />
        <div className="absolute top-1/2 -translate-y-1/2 w-1 h-5 bg-slate-400 rounded-full" style={{ left: `${Math.min(value, 100)}%`, transform: 'translateX(-50%) translateY(-50%)' }} />
      </div>
    </div>
  );
}

export default function CandidateResults() {
  const params = useParams<{ candidateId: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const { data: assessmentResults, isLoading: assessLoading } = useQuery<any[]>({
    queryKey: ["/api/assessment/candidate", params.candidateId, "results"],
    enabled: !!params.candidateId,
  });

  const { data: justification, isLoading: justLoading } = useQuery<any>({
    queryKey: ["/api/candidates", params.candidateId, "justification"],
    enabled: !!params.candidateId,
  });

  const { data: profile } = useQuery<any>({
    queryKey: ["/api/candidates", params.candidateId, "profile"],
    enabled: !!params.candidateId,
  });

  const { data: careerData, isLoading: careerLoading, error: careerError } = useQuery<any>({
    queryKey: ["/api/assessment/candidate", params.candidateId, "career-report"],
    enabled: !!params.candidateId,
    retry: 1,
    staleTime: 1000 * 60 * 10,
  });

  const { data: badgeData } = useQuery<any>({
    queryKey: ["/api/candidates", params.candidateId, "badge"],
    enabled: !!params.candidateId,
    retry: false,
  });

  const isLoading = assessLoading || justLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center">
        <div className="max-w-2xl w-full mx-auto px-4 space-y-4">
          <Skeleton className="h-8 w-48 mx-auto" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const latestSession = assessmentResults?.[0];
  const hasScores = justification?.final_potential_score != null;

  const dimensions = hasScores ? [
    { label: "Technical", value: Number(justification.technical_score || 0), icon: Target, gradient: "from-blue-500 to-indigo-500", color: "text-blue-600" },
    { label: "Cognitive", value: Number(justification.cognitive_score || 0), icon: Brain, gradient: "from-purple-500 to-violet-500", color: "text-purple-600" },
    { label: "Behavioral", value: Number(justification.behavioral_alignment || 0), icon: Star, gradient: "from-teal-500 to-emerald-500", color: "text-teal-600" },
    { label: "Experience", value: Number(justification.experience_depth || 0), icon: TrendingUp, gradient: "from-orange-500 to-rose-500", color: "text-orange-600" },
  ] : [];

  const strengths = dimensions.filter(d => d.value >= 60).sort((a, b) => b.value - a.value);
  const areasForGrowth = dimensions.filter(d => d.value < 60).sort((a, b) => a.value - b.value);
  const overallScore = hasScores ? Number(justification.final_potential_score) : (latestSession?.score || 0);
  const report = careerData?.report;

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      let pdfRes = await fetch(`/api/assessment/candidate/${params.candidateId}/career-report/pdf`);
      if (pdfRes.status === 404) {
        const genRes = await fetch(`/api/assessment/candidate/${params.candidateId}/career-report`);
        if (!genRes.ok) throw new Error("Failed to generate career report");
        pdfRes = await fetch(`/api/assessment/candidate/${params.candidateId}/career-report/pdf`);
      }
      if (!pdfRes.ok) throw new Error("Failed to generate PDF");
      const blob = await pdfRes.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Skill_Report.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      toast({ title: "Error", description: "Failed to download PDF. Please try again.", variant: "destructive" });
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/30"
            >
              <Trophy className="w-10 h-10 text-white" />
            </motion.div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-2">
              {latestSession?.job_posting_id ? "Your Results" : "Skill Verification Results"}
            </h1>
            <p className="text-slate-500">
              {latestSession?.job_posting_id ? "Here's a summary of your evaluation" : "Here's how you performed across your skill areas"}
            </p>
          </div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="border-0 shadow-xl mb-6">
              <CardContent className="p-8 text-center">
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Potential Score</p>
                <p className="text-7xl font-bold bg-gradient-to-r from-teal-600 to-emerald-500 bg-clip-text text-transparent">
                  {overallScore.toFixed(0)}
                </p>
                <p className="text-sm text-slate-400 mt-1">out of 100</p>
                {latestSession && (
                  <div className="mt-4 flex items-center justify-center gap-4 text-sm text-slate-500">
                    <span>{latestSession.questions_answered} questions completed</span>
                    {latestSession.score != null && (
                      <Badge className="bg-purple-50 text-purple-700 border-0">
                        Assessment: {latestSession.score.toFixed(0)}
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {(latestSession || hasScores) && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="mb-6">
              <Card className="border-0 shadow-xl">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <Button
                      onClick={handleDownloadPdf}
                      disabled={downloadingPdf}
                      className="w-full sm:w-auto bg-gradient-to-r from-emerald-600 to-teal-600 shadow-lg shadow-emerald-500/20"
                    >
                      {downloadingPdf ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Preparing PDF...</>
                      ) : (
                        <><Download className="w-4 h-4 mr-2" /> Download Full Report</>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full sm:w-auto border-blue-200 text-blue-700 hover:bg-blue-50"
                      onClick={() => {
                        const scoreText = overallScore > 0 ? ` and scored ${overallScore.toFixed(0)}/100` : "";
                        const text = `I just completed my Skill Justification Assessment on Daleel.ai${scoreText}!`;
                        const url = window.location.origin;
                        const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
                        window.open(linkedInUrl, "_blank", "width=600,height=500");
                      }}
                    >
                      <Linkedin className="w-4 h-4 mr-2" />
                      Share on LinkedIn
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {badgeData && !badgeData.error && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.37 }} className="mb-6">
              <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      badgeData.badge_level === "Advanced Validation" ? "bg-purple-100" :
                      badgeData.badge_level === "Applied Competency" ? "bg-emerald-100" : "bg-amber-100"
                    }`}>
                      <Award className={`w-6 h-6 ${
                        badgeData.badge_level === "Advanced Validation" ? "text-purple-600" :
                        badgeData.badge_level === "Applied Competency" ? "text-emerald-600" : "text-amber-600"
                      }`} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">Verification Badge</h3>
                      <Badge className={`text-xs border-0 mt-1 ${
                        badgeData.badge_level === "Advanced Validation" ? "bg-purple-100 text-purple-700" :
                        badgeData.badge_level === "Applied Competency" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                      }`}>
                        {badgeData.badge_level}
                      </Badge>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-white/70 rounded-xl p-3">
                      <p className="text-xs text-slate-400 mb-1">Overall Score</p>
                      <p className="text-lg font-bold text-slate-800">{badgeData.overall_score?.toFixed(1)}%</p>
                    </div>
                    <div className="bg-white/70 rounded-xl p-3">
                      <p className="text-xs text-slate-400 mb-1">Confidence</p>
                      <p className="text-lg font-bold text-slate-800">{badgeData.confidence_band}</p>
                    </div>
                  </div>
                  {badgeData.skills?.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs font-semibold text-slate-500 mb-2">Validated Skills</p>
                      <div className="flex flex-wrap gap-1.5">
                        {badgeData.skills.slice(0, 8).map((skill: string, i: number) => (
                          <Badge key={i} variant="outline" className="text-xs border-amber-200 text-amber-700 bg-white/70">{skill}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {badgeData.verification_url && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-amber-200 text-amber-700 hover:bg-amber-50"
                        onClick={() => window.open(badgeData.verification_url, "_blank")}
                      >
                        <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> View Badge
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-amber-200 text-amber-700 hover:bg-amber-50"
                        onClick={() => {
                          navigator.clipboard.writeText(window.location.origin + badgeData.verification_url);
                          toast({ title: "Badge link copied!" });
                        }}
                      >
                        <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy Link
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {hasScores && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <Card className="border-0 shadow-xl mb-6">
                <CardContent className="p-8">
                  <h3 className="text-lg font-bold text-slate-900 text-center mb-6">Skill Breakdown</h3>
                  <RadarChart values={dimensions.map(d => ({ label: d.label, value: d.value }))} />
                  <div className="grid grid-cols-2 gap-3 mt-6">
                    {dimensions.map((d) => (
                      <div key={d.label} className="bg-slate-50 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <d.icon className={`w-4 h-4 ${d.color}`} />
                          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{d.label}</p>
                        </div>
                        <p className="text-2xl font-bold text-slate-900">{d.value.toFixed(0)}</p>
                        <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2">
                          <div className={`bg-gradient-to-r ${d.gradient} h-1.5 rounded-full transition-all duration-1000`} style={{ width: `${Math.min(d.value, 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {strengths.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
              <Card className="border-0 shadow-xl mb-6">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5 text-emerald-500" />
                    <h3 className="font-bold text-slate-900">Your Strengths</h3>
                  </div>
                  <div className="space-y-3">
                    {strengths.map((s) => (
                      <div key={s.label} className="flex items-center gap-3 bg-emerald-50 rounded-xl p-4">
                        <div className={`w-10 h-10 bg-gradient-to-br ${s.gradient} rounded-xl flex items-center justify-center`}>
                          <s.icon className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-slate-800">{s.label}</p>
                          <p className="text-xs text-slate-500">Score: {s.value.toFixed(0)}/100</p>
                        </div>
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {areasForGrowth.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
              <Card className="border-0 shadow-xl mb-6">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-5 h-5 text-amber-500" />
                    <h3 className="font-bold text-slate-900">Areas for Growth</h3>
                  </div>
                  <div className="space-y-3">
                    {areasForGrowth.map((s) => (
                      <div key={s.label} className="flex items-center gap-3 bg-amber-50 rounded-xl p-4">
                        <div className={`w-10 h-10 bg-gradient-to-br ${s.gradient} rounded-xl flex items-center justify-center`}>
                          <s.icon className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-slate-800">{s.label}</p>
                          <p className="text-xs text-slate-500">Score: {s.value.toFixed(0)}/100 - room to improve</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-amber-400" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {careerLoading && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
              <Card className="border-0 shadow-xl">
                <CardContent className="p-8 text-center">
                  <div className="animate-pulse space-y-4">
                    <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto">
                      <Compass className="w-7 h-7 text-indigo-400 animate-spin" />
                    </div>
                    <p className="text-slate-500 font-medium">Generating your AI-powered career analysis...</p>
                    <p className="text-xs text-slate-400">Analyzing talent profile, skill gaps, and market benchmarking</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {report && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 mb-6">

              {report.career_summary && (
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Compass className="w-5 h-5 text-indigo-500" />
                      <h3 className="font-bold text-slate-900">Career Overview</h3>
                    </div>
                    <p className="text-slate-600 leading-relaxed">{report.career_summary}</p>
                  </CardContent>
                </Card>
              )}

              {report.talent_analysis && (
                <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-50 to-violet-50">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Eye className="w-5 h-5 text-indigo-600" />
                      <h3 className="font-bold text-slate-900">AI Talent Analysis</h3>
                    </div>
                    {report.talent_analysis.overall_assessment && (
                      <p className="text-slate-600 leading-relaxed mb-4">{report.talent_analysis.overall_assessment}</p>
                    )}
                    <div className="flex flex-wrap gap-3 mb-4">
                      {report.talent_analysis.competency_level && (
                        <Badge className={`text-sm px-3 py-1 border-0 ${
                          report.talent_analysis.competency_level === "expert" ? "bg-purple-100 text-purple-800" :
                          report.talent_analysis.competency_level === "advanced" ? "bg-emerald-100 text-emerald-800" :
                          report.talent_analysis.competency_level === "intermediate" ? "bg-blue-100 text-blue-800" :
                          "bg-amber-100 text-amber-800"
                        }`}>
                          <Shield className="w-3.5 h-3.5 mr-1.5" />
                          {report.talent_analysis.competency_level.charAt(0).toUpperCase() + report.talent_analysis.competency_level.slice(1)} Level
                        </Badge>
                      )}
                    </div>
                    {report.talent_analysis.standout_qualities?.length > 0 && (
                      <div className="space-y-2 mb-4">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Standout Qualities</p>
                        <div className="flex flex-wrap gap-2">
                          {report.talent_analysis.standout_qualities.map((q: string, i: number) => (
                            <Badge key={i} variant="outline" className="text-xs border-indigo-200 text-indigo-700 bg-white">
                              <Zap className="w-3 h-3 mr-1" />{q}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {report.talent_analysis.hiring_recommendation && (
                      <div className="bg-white/70 rounded-xl p-4 border border-indigo-100">
                        <p className="text-xs font-semibold text-indigo-600 mb-1">Hiring Recommendation</p>
                        <p className="text-sm text-slate-700">{report.talent_analysis.hiring_recommendation}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {report.skill_gaps?.length > 0 && (
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <AlertTriangle className="w-5 h-5 text-rose-500" />
                      <h3 className="font-bold text-slate-900">Skill Gaps Analysis</h3>
                    </div>
                    <div className="space-y-4">
                      {report.skill_gaps.map((gap: any, i: number) => (
                        <div key={i} className={`rounded-xl p-4 border ${
                          gap.gap_severity === "critical" ? "bg-red-50 border-red-200" :
                          gap.gap_severity === "moderate" ? "bg-amber-50 border-amber-200" :
                          "bg-green-50 border-green-200"
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <p className="font-semibold text-slate-800">{gap.skill}</p>
                            <Badge className={`text-xs border-0 ${
                              gap.gap_severity === "critical" ? "bg-red-100 text-red-700" :
                              gap.gap_severity === "moderate" ? "bg-amber-100 text-amber-700" :
                              "bg-green-100 text-green-700"
                            }`}>
                              {gap.gap_severity}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-slate-500 mb-2">
                            {gap.current_proficiency && (
                              <span>Current: <span className="font-medium text-slate-700">{gap.current_proficiency}</span></span>
                            )}
                            {gap.market_demand && (
                              <span>Demand: <span className={`font-medium ${gap.market_demand === "high" ? "text-emerald-600" : gap.market_demand === "medium" ? "text-blue-600" : "text-slate-600"}`}>{gap.market_demand}</span></span>
                            )}
                          </div>
                          {gap.recommendation && (
                            <p className="text-sm text-slate-600 mb-1">{gap.recommendation}</p>
                          )}
                          {gap.market_context && (
                            <p className="text-xs text-purple-600 italic">{gap.market_context}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {report.market_benchmarking && (
                <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-50 to-sky-50">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-5">
                      <BarChart3 className="w-5 h-5 text-blue-600" />
                      <h3 className="font-bold text-slate-900">Market Benchmarking</h3>
                    </div>

                    {report.market_benchmarking.percentile_estimate != null && (
                      <div className="bg-white/80 rounded-xl p-5 border border-blue-100 mb-5">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-sm font-semibold text-slate-700">Market Percentile</p>
                          <div className="flex items-center gap-1.5">
                            <Gauge className="w-4 h-4 text-blue-500" />
                            <span className={`text-2xl font-bold ${
                              report.market_benchmarking.percentile_estimate >= 75 ? "text-emerald-600" :
                              report.market_benchmarking.percentile_estimate >= 50 ? "text-blue-600" :
                              "text-amber-600"
                            }`}>
                              {report.market_benchmarking.percentile_estimate}th
                            </span>
                          </div>
                        </div>
                        <PercentileBar value={report.market_benchmarking.percentile_estimate} />
                      </div>
                    )}

                    {report.market_benchmarking.market_positioning && (
                      <p className="text-slate-600 text-sm leading-relaxed mb-4">{report.market_benchmarking.market_positioning}</p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                      {report.market_benchmarking.in_demand_skills_matched?.length > 0 && (
                        <div className="bg-white/70 rounded-xl p-4 border border-emerald-100">
                          <p className="text-xs font-semibold text-emerald-600 mb-2">In-Demand Skills You Have</p>
                          <div className="flex flex-wrap gap-1.5">
                            {report.market_benchmarking.in_demand_skills_matched.map((skill: string, i: number) => (
                              <Badge key={i} className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">{skill}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {report.market_benchmarking.trending_skills_missing?.length > 0 && (
                        <div className="bg-white/70 rounded-xl p-4 border border-amber-100">
                          <p className="text-xs font-semibold text-amber-600 mb-2">Trending Skills to Learn</p>
                          <div className="flex flex-wrap gap-1.5">
                            {report.market_benchmarking.trending_skills_missing.map((skill: string, i: number) => (
                              <Badge key={i} variant="outline" className="text-xs border-amber-200 text-amber-700">{skill}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {report.market_benchmarking.salary_insight && (
                      <div className="bg-white/70 rounded-xl p-3 border border-blue-100 mb-3">
                        <p className="text-xs font-semibold text-blue-600 mb-1">Salary Insight</p>
                        <p className="text-sm text-slate-700">{report.market_benchmarking.salary_insight}</p>
                      </div>
                    )}

                    {report.market_benchmarking.industry_outlook && (
                      <div className="bg-white/70 rounded-xl p-3 border border-sky-100">
                        <p className="text-xs font-semibold text-sky-600 mb-1">Industry Outlook</p>
                        <p className="text-sm text-slate-700">{report.market_benchmarking.industry_outlook}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {report.strengths?.length > 0 && (
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Lightbulb className="w-5 h-5 text-amber-500" />
                      <h3 className="font-bold text-slate-900">Key Strengths</h3>
                    </div>
                    <div className="space-y-3">
                      {report.strengths.map((s: any, i: number) => (
                        <div key={i} className="bg-amber-50 rounded-xl p-4">
                          <p className="font-medium text-slate-800 mb-1">{s.area}</p>
                          <p className="text-sm text-slate-600 mb-2">{s.description}</p>
                          {s.actionable_tip && (
                            <div className="flex items-start gap-2 mt-2 bg-white rounded-lg p-3">
                              <ArrowRight className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                              <p className="text-xs text-slate-500">{s.actionable_tip}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {report.development_areas?.length > 0 && (
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Target className="w-5 h-5 text-orange-500" />
                      <h3 className="font-bold text-slate-900">Development Areas</h3>
                    </div>
                    <div className="space-y-3">
                      {report.development_areas.map((d: any, i: number) => (
                        <div key={i} className="bg-orange-50 rounded-xl p-4">
                          <p className="font-medium text-slate-800 mb-1">{d.area}</p>
                          {d.current_level && <p className="text-xs text-slate-500 mb-1">Current: {d.current_level}</p>}
                          {d.target_description && <p className="text-sm text-slate-600 mb-2">{d.target_description}</p>}
                          {d.resources?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {d.resources.map((r: string, j: number) => (
                                <Badge key={j} variant="outline" className="text-xs border-orange-200 text-orange-600">{r}</Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {report.career_paths?.length > 0 && (
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <MapPin className="w-5 h-5 text-purple-500" />
                      <h3 className="font-bold text-slate-900">Recommended Career Paths</h3>
                    </div>
                    <div className="space-y-4">
                      {report.career_paths.map((path: any, i: number) => (
                        <div key={i} className="bg-purple-50 rounded-xl p-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="font-semibold text-slate-800">{path.role_title}</p>
                            {path.fit_score && (
                              <Badge className="bg-purple-100 text-purple-700 border-0">{path.fit_score}% fit</Badge>
                            )}
                          </div>
                          <p className="text-sm text-slate-600 mb-2">{path.reasoning}</p>
                          {path.timeline && (
                            <p className="text-xs text-purple-600 font-medium">Timeline: {path.timeline}</p>
                          )}
                          {path.skills_to_develop?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {path.skills_to_develop.map((skill: string, j: number) => (
                                <Badge key={j} variant="outline" className="text-xs border-purple-200 text-purple-600">{skill}</Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {report.learning_roadmap?.length > 0 && (
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <BookOpen className="w-5 h-5 text-blue-500" />
                      <h3 className="font-bold text-slate-900">Learning Roadmap</h3>
                    </div>
                    <div className="space-y-3">
                      {report.learning_roadmap.map((item: any, i: number) => (
                        <div key={i} className="flex items-center gap-3 bg-blue-50 rounded-xl p-4">
                          <div className={`w-3 h-3 rounded-full shrink-0 ${
                            item.priority === "high" ? "bg-red-400" :
                            item.priority === "medium" ? "bg-amber-400" : "bg-green-400"
                          }`} />
                          <div className="flex-1">
                            <p className="font-medium text-slate-800 text-sm">{item.topic}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs border-blue-200 text-blue-600">{item.type}</Badge>
                              {item.estimated_duration && (
                                <span className="text-xs text-slate-400">{item.estimated_duration}</span>
                              )}
                            </div>
                          </div>
                          <Badge className={`text-xs border-0 ${
                            item.priority === "high" ? "bg-red-100 text-red-700" :
                            item.priority === "medium" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"
                          }`}>
                            {item.priority}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {report.short_term_goals?.length > 0 && (
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Target className="w-5 h-5 text-teal-500" />
                      <h3 className="font-bold text-slate-900">Short-Term Goals (3-6 months)</h3>
                    </div>
                    <div className="space-y-2">
                      {report.short_term_goals.map((goal: string, i: number) => (
                        <div key={i} className="flex items-start gap-3 bg-teal-50 rounded-xl p-4">
                          <CheckCircle2 className="w-4 h-4 text-teal-500 mt-0.5 shrink-0" />
                          <p className="text-sm text-slate-700">{goal}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {report.long_term_vision && (
                <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-50 to-purple-50">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Rocket className="w-5 h-5 text-indigo-500" />
                      <h3 className="font-bold text-slate-900">Long-Term Vision</h3>
                    </div>
                    <p className="text-slate-600 leading-relaxed">{report.long_term_vision}</p>
                  </CardContent>
                </Card>
              )}

              {report.personality_insights && (
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <GraduationCap className="w-5 h-5 text-rose-500" />
                      <h3 className="font-bold text-slate-900">Personality Insights</h3>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{report.personality_insights}</p>
                  </CardContent>
                </Card>
              )}

              <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-50 to-teal-50">
                <CardContent className="p-6 text-center">
                  <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-lg mb-2">Download Your Full Report</h3>
                  <p className="text-sm text-slate-500 mb-4">
                    Save your complete career analysis as a beautifully formatted PDF with talent analysis, skill gaps, and market benchmarking.
                  </p>
                  <Button
                    onClick={handleDownloadPdf}
                    disabled={downloadingPdf}
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 shadow-lg shadow-emerald-500/20"
                  >
                    {downloadingPdf ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Preparing PDF...</>
                    ) : (
                      <><Download className="w-4 h-4 mr-2" /> Download PDF Report</>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {careerError && !report && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
              <Card className="border-0 shadow-xl border-red-100">
                <CardContent className="p-6 text-center">
                  <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-3" />
                  <p className="text-slate-600 text-sm">Unable to generate your career analysis right now. Please try refreshing the page.</p>
                </CardContent>
              </Card>
            </motion.div>
          )}

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="text-center">
            <p className="text-sm text-slate-400 mb-4">
              {latestSession?.job_posting_id
                ? "Your results have been sent to the employer for review."
                : "Your skill verification is complete. Use your career report to guide your development."}
            </p>
            <Button variant="outline" onClick={() => setLocation("/")}>
              <Home className="w-4 h-4 mr-2" /> Back to Home
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
