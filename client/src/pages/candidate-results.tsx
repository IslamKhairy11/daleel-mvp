import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Trophy, Target, Brain, TrendingUp, Star,
  CheckCircle2, ArrowRight, Sparkles, Home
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

export default function CandidateResults() {
  const params = useParams<{ candidateId: string }>();
  const [, setLocation] = useLocation();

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

  const strengths = dimensions
    .filter(d => d.value >= 60)
    .sort((a, b) => b.value - a.value);

  const areasForGrowth = dimensions
    .filter(d => d.value < 60)
    .sort((a, b) => a.value - b.value);

  const overallScore = hasScores ? Number(justification.final_potential_score) : (latestSession?.score || 0);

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
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-2">Your Results</h1>
            <p className="text-slate-500">Here's a summary of your evaluation</p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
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

          {hasScores && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="border-0 shadow-xl mb-6">
                <CardContent className="p-8">
                  <h3 className="text-lg font-bold text-slate-900 text-center mb-6">Skill Breakdown</h3>
                  <RadarChart
                    values={dimensions.map(d => ({ label: d.label, value: d.value }))}
                  />
                  <div className="grid grid-cols-2 gap-3 mt-6">
                    {dimensions.map((d) => (
                      <div key={d.label} className="bg-slate-50 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <d.icon className={`w-4 h-4 ${d.color}`} />
                          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{d.label}</p>
                        </div>
                        <p className="text-2xl font-bold text-slate-900">{d.value.toFixed(0)}</p>
                        <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2">
                          <div
                            className={`bg-gradient-to-r ${d.gradient} h-1.5 rounded-full transition-all duration-1000`}
                            style={{ width: `${Math.min(d.value, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {strengths.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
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
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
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

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-center"
          >
            <p className="text-sm text-slate-400 mb-4">Your results have been sent to the employer for review.</p>
            <Button variant="outline" onClick={() => setLocation("/")}>
              <Home className="w-4 h-4 mr-2" /> Back to Home
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
