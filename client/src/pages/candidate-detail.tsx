import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { motion } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft, Sparkles, Loader2, AlertCircle, CheckCircle2,
  TrendingUp, ShieldAlert, Brain, Target, FileText, Star,
  Map, Download, Clock, Eye, Shield, BarChart3, Timer
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

const fadeIn = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

function RadarChart({ values }: { values: { label: string; value: number }[] }) {
  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const r = 90;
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
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[280px] mx-auto">
      {gridPolygons.map((pts, i) => (
        <polygon key={i} points={pts} fill="none" stroke="#e2e8f0" strokeWidth="1" />
      ))}
      {values.map((_, i) => {
        const p = getPoint(i, r);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#e2e8f0" strokeWidth="1" />;
      })}
      <polygon points={dataPolygon} fill="url(#radarGradient)" stroke="url(#radarStroke)" strokeWidth="2.5" />
      <defs>
        <linearGradient id="radarGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(13,148,136,0.15)" />
          <stop offset="100%" stopColor="rgba(16,185,129,0.15)" />
        </linearGradient>
        <linearGradient id="radarStroke" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
      </defs>
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="5" fill="white" stroke="#0d9488" strokeWidth="2.5" />
      ))}
      {values.map((v, i) => {
        const p = getPoint(i, r + 24);
        return (
          <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" className="text-[11px] font-medium fill-slate-500">
            {v.label}
          </text>
        );
      })}
    </svg>
  );
}

export default function CandidateDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { toast } = useToast();

  const { data: candidate, isLoading } = useQuery<any>({
    queryKey: ["/api/candidates", id],
  });

  const { data: profile, isLoading: profileLoading } = useQuery<any>({
    queryKey: ["/api/candidates", id, "profile"],
    enabled: !!id,
  });

  const { data: justification, isLoading: justLoading } = useQuery<any>({
    queryKey: ["/api/candidates", id, "justification"],
    enabled: !!id,
  });

  const { data: assessmentResults } = useQuery<any[]>({
    queryKey: ["/api/assessment/candidate", id, "results"],
    enabled: !!id,
  });

  const { data: skillMatch } = useQuery<any>({
    queryKey: ["/api/candidates", id, "skill-match"],
    enabled: !!id,
  });

  const { data: analytics } = useQuery<any>({
    queryKey: ["/api/assessment/analytics", id],
    queryFn: async () => {
      const res = await fetch(`/api/assessment/analytics/${id}`);
      if (!res.ok) return { has_data: false };
      return res.json();
    },
    enabled: !!id,
  });

  const scoreMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/candidates/${id}/score`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/candidates", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/candidates", id, "justification"] });
      toast({ title: "AI scoring complete" });
    },
    onError: (e: Error) => {
      toast({ title: "Scoring failed", description: e.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-8 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center">
        <AlertCircle className="w-12 h-12 mx-auto text-slate-300 mb-4" />
        <p className="text-slate-500">Candidate not found</p>
        <Link href="/employer/dashboard">
          <Button variant="outline" className="mt-4">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const renderSection = (title: string, data: any) => {
    if (!data) return null;
    if (Array.isArray(data)) {
      return (
        <div className="mb-6">
          <h4 className="font-semibold text-slate-900 mb-3 text-sm">{title}</h4>
          <div className="flex flex-wrap gap-2">
            {data.map((item: any, i: number) => (
              <Badge key={i} className="bg-teal-50 text-teal-700 border-0 font-medium">
                {typeof item === "string" ? item : (item.degree || item.title || item.company || JSON.stringify(item))}
              </Badge>
            ))}
          </div>
        </div>
      );
    }
    if (typeof data === "object") {
      return (
        <div className="mb-6">
          <h4 className="font-semibold text-slate-900 mb-3 text-sm">{title}</h4>
          <div className="bg-slate-50 rounded-xl p-4 space-y-2">
            {Object.entries(data).map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm">
                <span className="text-slate-400 capitalize">{k.replace(/_/g, " ")}</span>
                <span className="text-slate-700 font-medium">{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="mb-6">
        <h4 className="font-semibold text-slate-900 mb-2 text-sm">{title}</h4>
        <p className="text-slate-600">{String(data)}</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="bg-white/80 backdrop-blur-xl border-b border-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
          <Link href="/employer/dashboard">
            <Button variant="ghost" size="sm" className="text-slate-500 hover:text-slate-700">
              <ArrowLeft className="w-4 h-4 mr-2" /> Dashboard
            </Button>
          </Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div initial="hidden" animate="visible" variants={fadeIn}>
          <Card className="mb-6 border-0 shadow-lg">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{candidate.name}</h1>
                <p className="text-slate-400 mt-1">{candidate.email}</p>
                <div className="mt-3 flex items-center gap-2">
                  {candidate.parsed_status === "parsed" ? (
                    <Badge className="bg-emerald-50 text-emerald-700 border-0">Parsed</Badge>
                  ) : candidate.parsed_status === "error" ? (
                    <Badge variant="destructive">Error</Badge>
                  ) : (
                    <Badge variant="secondary">Pending</Badge>
                  )}
                  {assessmentResults && assessmentResults.length > 0 && (
                    <Badge className="bg-purple-50 text-purple-700 border-0">Assessment Complete</Badge>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="border-blue-200 text-blue-600 hover:bg-blue-50"
                  onClick={() => {
                    const token = localStorage.getItem("daleel_token");
                    fetch(`/api/candidates/${params.id}/cv/download`, {
                      headers: { Authorization: `Bearer ${token}` },
                    }).then(res => {
                      if (!res.ok) { toast({ title: "CV not available", variant: "destructive" }); return; }
                      res.blob().then(blob => {
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `${candidate?.name || "candidate"}_CV.pdf`;
                        a.click();
                        URL.revokeObjectURL(url);
                      });
                    });
                  }}
                >
                  <FileText className="w-4 h-4 mr-2" /> Download CV
                </Button>
                <Button
                  variant="outline"
                  className="border-slate-200"
                  onClick={() => {
                    window.print();
                  }}
                >
                  <Download className="w-4 h-4 mr-2" /> Export PDF
                </Button>
                <Button
                  className="bg-gradient-to-r from-teal-600 to-emerald-600 shadow-lg shadow-teal-500/20"
                  disabled={scoreMutation.isPending || candidate.parsed_status !== "parsed"}
                  onClick={() => scoreMutation.mutate()}
                >
                  {scoreMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
                  AI Score
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <Tabs defaultValue="profile">
          <TabsList className="bg-slate-100/50 p-1 mb-6">
            <TabsTrigger value="profile" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <FileText className="w-4 h-4 mr-2" /> Profile
            </TabsTrigger>
            <TabsTrigger value="skillmap" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Map className="w-4 h-4 mr-2" /> Skill Map
            </TabsTrigger>
            <TabsTrigger value="scores" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Target className="w-4 h-4 mr-2" /> Scores
            </TabsTrigger>
            <TabsTrigger value="assessment" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Brain className="w-4 h-4 mr-2" /> Assessment
            </TabsTrigger>
            <TabsTrigger value="justification" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Star className="w-4 h-4 mr-2" /> AI Report
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <BarChart3 className="w-4 h-4 mr-2" /> Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <motion.div initial="hidden" animate="visible" variants={fadeIn}>
              <Card className="border-0 shadow-md">
                <CardContent className="p-6">
                  {profileLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
                    </div>
                  ) : !profile ? (
                    <div className="text-center py-12">
                      <FileText className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                      <p className="text-slate-400">No profile data available. CV may not be parsed yet.</p>
                    </div>
                  ) : (
                    <>
                      {profile.years_experience != null && renderSection("Years of Experience", profile.years_experience)}
                      {profile.last_employer && renderSection("Last Employer", profile.last_employer)}
                      {profile.last_position && renderSection("Last Position", profile.last_position)}
                      {profile.education_json && renderSection("Education", profile.education_json)}
                      {profile.experience_json && renderSection("Experience", profile.experience_json)}
                      {profile.skills_json && renderSection("Skills", profile.skills_json)}
                      {profile.tools_json && renderSection("Tools & Technologies", profile.tools_json)}
                    </>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="skillmap">
            <motion.div initial="hidden" animate="visible" variants={fadeIn}>
              {skillMatch && !skillMatch.no_job && (
                <Card className="border-0 shadow-md mb-6">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h4 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                        <Target className="w-4 h-4 text-teal-500" /> Skill-Job Match Analysis
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">Match Score</span>
                        <span className={`text-2xl font-bold ${
                          skillMatch.match_percentage >= 70 ? "text-emerald-600" :
                          skillMatch.match_percentage >= 40 ? "text-amber-600" : "text-red-500"
                        }`}>
                          {skillMatch.match_percentage}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-3 mb-6">
                      <div
                        className={`h-3 rounded-full transition-all duration-1000 ${
                          skillMatch.match_percentage >= 70 ? "bg-gradient-to-r from-emerald-500 to-teal-500" :
                          skillMatch.match_percentage >= 40 ? "bg-gradient-to-r from-amber-400 to-orange-500" :
                          "bg-gradient-to-r from-red-400 to-rose-500"
                        }`}
                        style={{ width: `${Math.min(skillMatch.match_percentage, 100)}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {skillMatch.matched_skills?.length > 0 && (
                        <div>
                          <h5 className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Matched Skills ({skillMatch.matched_skills.length})
                          </h5>
                          <div className="space-y-2">
                            {skillMatch.matched_skills.map((m: any, i: number) => (
                              <div key={i} className="bg-emerald-50 rounded-lg p-3 flex items-center justify-between">
                                <div>
                                  <span className="text-sm font-medium text-emerald-800">
                                    {typeof m === "string" ? m : m.required}
                                  </span>
                                  {typeof m === "object" && m.candidate_skill && m.candidate_skill !== m.required && (
                                    <span className="text-xs text-emerald-600 ml-1">
                                      (via {m.candidate_skill})
                                    </span>
                                  )}
                                </div>
                                {typeof m === "object" && m.similarity != null && (
                                  <Badge className="bg-emerald-100 text-emerald-700 border-0 text-xs">
                                    {Math.round(m.similarity * 100)}%
                                  </Badge>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {skillMatch.missing_skills?.length > 0 && (
                        <div>
                          <h5 className="text-xs font-semibold text-red-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" /> Missing Skills ({skillMatch.missing_skills.length})
                          </h5>
                          <div className="space-y-2">
                            {skillMatch.missing_skills.map((s: string, i: number) => (
                              <div key={i} className="bg-red-50 rounded-lg p-3">
                                <span className="text-sm font-medium text-red-700">{s}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    {skillMatch.extra_skills?.length > 0 && (
                      <div className="mt-6">
                        <h5 className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" /> Additional Skills ({skillMatch.extra_skills.length})
                        </h5>
                        <div className="flex flex-wrap gap-2">
                          {skillMatch.extra_skills.map((s: string, i: number) => (
                            <Badge key={i} className="bg-blue-50 text-blue-700 border-0 text-sm">{s}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
              <Card className="border-0 shadow-md">
                <CardContent className="p-6">
                  {profileLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
                    </div>
                  ) : !profile?.skills_json && !profile?.tools_json ? (
                    <div className="text-center py-12">
                      <Map className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                      <p className="text-slate-400">No skill data available. CV may not be parsed yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {profile?.skills_json && (
                        <div>
                          <h4 className="font-semibold text-slate-900 mb-4 text-sm flex items-center gap-2">
                            <Target className="w-4 h-4 text-teal-500" /> Skills
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {(Array.isArray(profile.skills_json) ? profile.skills_json : Object.keys(profile.skills_json)).map((skill: any, i: number) => {
                              const name = typeof skill === "string" ? skill : (skill.name || skill.skill || JSON.stringify(skill));
                              const level = typeof skill === "object" ? (skill.level || skill.proficiency) : null;
                              return (
                                <div key={i} className="bg-gradient-to-br from-slate-50 to-teal-50/30 rounded-xl p-4 border border-slate-100">
                                  <p className="font-medium text-slate-800 text-sm">{name}</p>
                                  {level && (
                                    <div className="mt-2">
                                      <div className="w-full bg-slate-200 rounded-full h-1.5">
                                        <div
                                          className="bg-gradient-to-r from-teal-500 to-emerald-500 h-1.5 rounded-full"
                                          style={{ width: `${typeof level === "number" ? level : level === "expert" ? 90 : level === "advanced" ? 75 : level === "intermediate" ? 55 : 35}%` }}
                                        />
                                      </div>
                                      <p className="text-xs text-slate-400 mt-1 capitalize">{String(level)}</p>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      {profile?.tools_json && (
                        <div>
                          <h4 className="font-semibold text-slate-900 mb-4 text-sm flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-purple-500" /> Tools & Technologies
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {(Array.isArray(profile.tools_json) ? profile.tools_json : Object.keys(profile.tools_json)).map((tool: any, i: number) => (
                              <Badge key={i} className="bg-purple-50 text-purple-700 border-0 px-3 py-1.5 text-sm font-medium">
                                {typeof tool === "string" ? tool : (tool.name || JSON.stringify(tool))}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {justification && (
                        <div className="mt-4">
                          <Separator className="mb-4" />
                          <h4 className="font-semibold text-slate-900 mb-4 text-sm flex items-center gap-2">
                            <Brain className="w-4 h-4 text-blue-500" /> Dimension Scores
                          </h4>
                          <RadarChart
                            values={[
                              { label: "Technical", value: Number(justification.technical_score || 0) },
                              { label: "Cognitive", value: Number(justification.cognitive_score || 0) },
                              { label: "Behavioral", value: Number(justification.behavioral_alignment || 0) },
                              { label: "Experience", value: Number(justification.experience_depth || 0) },
                            ]}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="scores">
            <motion.div initial="hidden" animate="visible" variants={fadeIn}>
              <Card className="border-0 shadow-md">
                <CardContent className="p-6">
                  {justLoading ? (
                    <Skeleton className="h-64 w-full rounded-lg" />
                  ) : !justification ? (
                    <div className="text-center py-12">
                      <Target className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                      <p className="text-slate-400">No scores yet. Run AI scoring first.</p>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      <div className="text-center">
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Final Potential Score</p>
                        <p className="text-6xl font-bold bg-gradient-to-r from-teal-600 to-emerald-500 bg-clip-text text-transparent">
                          {Number(justification.final_potential_score || 0).toFixed(1)}
                        </p>
                      </div>
                      <Separator />
                      <RadarChart
                        values={[
                          { label: "Technical", value: Number(justification.technical_score || 0) },
                          { label: "Cognitive", value: Number(justification.cognitive_score || 0) },
                          { label: "Behavioral", value: Number(justification.behavioral_alignment || 0) },
                          { label: "Experience", value: Number(justification.experience_depth || 0) },
                        ]}
                      />
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { label: "Technical", value: justification.technical_score, gradient: "from-blue-500 to-indigo-500" },
                          { label: "Cognitive", value: justification.cognitive_score, gradient: "from-purple-500 to-violet-500" },
                          { label: "Behavioral", value: justification.behavioral_alignment, gradient: "from-teal-500 to-emerald-500" },
                          { label: "Experience", value: justification.experience_depth, gradient: "from-orange-500 to-rose-500" },
                        ].map((d) => (
                          <div key={d.label} className="bg-slate-50 rounded-xl p-5">
                            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{d.label}</p>
                            <p className="text-3xl font-bold text-slate-900 mt-1">{Number(d.value || 0).toFixed(1)}</p>
                            <div className="w-full bg-slate-200 rounded-full h-2 mt-3">
                              <div
                                className={`bg-gradient-to-r ${d.gradient} h-2 rounded-full transition-all duration-1000`}
                                style={{ width: `${Math.min(Number(d.value || 0), 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="assessment">
            <motion.div initial="hidden" animate="visible" variants={fadeIn}>
              <Card className="border-0 shadow-md">
                <CardContent className="p-6">
                  {!assessmentResults || assessmentResults.length === 0 ? (
                    <div className="text-center py-12">
                      <Brain className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                      <p className="text-slate-400">No assessment taken yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {assessmentResults.map((session: any, i: number) => (
                        <div key={i} className="bg-slate-50 rounded-xl p-5">
                          <div className="flex items-center justify-between mb-3">
                            <Badge className={session.status === "completed" ? "bg-emerald-50 text-emerald-700 border-0" : "bg-amber-50 text-amber-700 border-0"}>
                              {session.status}
                            </Badge>
                            <span className="text-xs text-slate-400">
                              {session.questions_answered} questions
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-4">
                            <div>
                              <p className="text-xs text-slate-400">Score</p>
                              <p className="text-2xl font-bold text-slate-900">{session.score?.toFixed(0) || "--"}</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-400">Ability (theta)</p>
                              <p className="text-2xl font-bold text-slate-900">{session.theta?.toFixed(2) || "--"}</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-400">Precision (SE)</p>
                              <p className="text-2xl font-bold text-slate-900">{session.se?.toFixed(2) || "--"}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="justification">
            <motion.div initial="hidden" animate="visible" variants={fadeIn}>
              <Card className="border-0 shadow-md">
                <CardContent className="p-6">
                  {justLoading ? (
                    <Skeleton className="h-64 w-full rounded-lg" />
                  ) : !justification?.justification_json ? (
                    <div className="text-center py-12">
                      <Star className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                      <p className="text-slate-400">No AI report available. Run scoring first.</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {justification.justification_json.recommendation && (
                        <div className="bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200/50 rounded-xl p-5">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle2 className="w-5 h-5 text-teal-600" />
                            <h4 className="font-bold text-teal-800">Recommendation</h4>
                          </div>
                          <p className="text-teal-700 font-medium text-lg">{justification.justification_json.recommendation}</p>
                          {justification.justification_json.confidence_level && (
                            <Badge className="mt-2 bg-teal-100 text-teal-700 border-0">
                              {justification.justification_json.confidence_level} Confidence
                            </Badge>
                          )}
                        </div>
                      )}

                      {justification.justification_json.overall_assessment && (
                        <div>
                          <h4 className="font-semibold text-slate-900 mb-2 text-sm">Overall Assessment</h4>
                          <p className="text-slate-600 bg-slate-50 rounded-xl p-4">{justification.justification_json.overall_assessment}</p>
                        </div>
                      )}

                      {justification.justification_json.evidence_summary?.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-slate-900 mb-3 text-sm">Evidence Summary</h4>
                          <div className="space-y-2">
                            {justification.justification_json.evidence_summary.map((e: any, i: number) => (
                              <div key={i} className="bg-slate-50 rounded-xl p-4 flex items-start gap-3">
                                <div className={`w-2 h-2 rounded-full mt-2 ${
                                  e.impact === "positive" ? "bg-emerald-500" : e.impact === "negative" ? "bg-red-500" : "bg-slate-300"
                                }`} />
                                <div>
                                  {e.category && <p className="font-medium text-slate-700 text-sm">{e.category}</p>}
                                  <p className="text-slate-500 text-sm">{e.finding || e.evidence || e.description}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {justification.justification_json.risk_factors?.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-3">
                            <ShieldAlert className="w-5 h-5 text-amber-500" />
                            <h4 className="font-semibold text-slate-900 text-sm">Risk Factors</h4>
                          </div>
                          <ul className="space-y-2">
                            {justification.justification_json.risk_factors.map((r: string, i: number) => (
                              <li key={i} className="text-sm text-slate-600 bg-amber-50 rounded-lg p-3 flex items-start gap-2">
                                <span className="text-amber-500 mt-0.5">!</span> {r}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {justification.justification_json.growth_indicators?.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-3">
                            <TrendingUp className="w-5 h-5 text-emerald-500" />
                            <h4 className="font-semibold text-slate-900 text-sm">Growth Indicators</h4>
                          </div>
                          <ul className="space-y-2">
                            {justification.justification_json.growth_indicators.map((g: string, i: number) => (
                              <li key={i} className="text-sm text-slate-600 bg-emerald-50 rounded-lg p-3 flex items-start gap-2">
                                <TrendingUp className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" /> {g}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {justification.justification_json.interview_recommendations?.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-slate-900 mb-3 text-sm">Interview Recommendations</h4>
                          <div className="flex flex-wrap gap-2">
                            {justification.justification_json.interview_recommendations.map((r: string, i: number) => (
                              <Badge key={i} className="bg-blue-50 text-blue-700 border-0">{r}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="analytics">
            <motion.div initial="hidden" animate="visible" variants={fadeIn}>
              {!analytics || !analytics.has_data ? (
                <Card className="border-0 shadow-md">
                  <CardContent className="p-6">
                    <div className="text-center py-12">
                      <BarChart3 className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                      <p className="text-slate-400">No analytics data available yet. The candidate needs to complete an assessment first.</p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="border-0 shadow-md">
                      <CardContent className="p-5">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                            <Timer className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-xs text-slate-400 font-medium">Total Time</p>
                            <p className="text-xl font-bold text-slate-900">{analytics.summary?.total_time_ms ? `${Math.round(analytics.summary.total_time_ms / 1000)}s` : "N/A"}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-3">
                          <div className="bg-slate-50 rounded-lg p-2 text-center">
                            <p className="text-[10px] text-slate-400">Avg/Question</p>
                            <p className="text-sm font-semibold text-slate-700">{analytics.summary?.avg_time_per_question_ms ? `${(analytics.summary.avg_time_per_question_ms / 1000).toFixed(1)}s` : "N/A"}</p>
                          </div>
                          <div className="bg-slate-50 rounded-lg p-2 text-center">
                            <p className="text-[10px] text-slate-400">Questions</p>
                            <p className="text-sm font-semibold text-slate-700">{analytics.summary?.total_questions || 0}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border-0 shadow-md">
                      <CardContent className="p-5">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                            <Target className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div>
                            <p className="text-xs text-slate-400 font-medium">Accuracy</p>
                            <p className="text-xl font-bold text-slate-900">{analytics.summary?.accuracy_percent != null ? `${Math.round(analytics.summary.accuracy_percent)}%` : "N/A"}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-3">
                          <div className="bg-slate-50 rounded-lg p-2 text-center">
                            <p className="text-[10px] text-slate-400">Fastest</p>
                            <p className="text-sm font-semibold text-slate-700">{analytics.summary?.fastest_question_ms ? `${(analytics.summary.fastest_question_ms / 1000).toFixed(1)}s` : "N/A"}</p>
                          </div>
                          <div className="bg-slate-50 rounded-lg p-2 text-center">
                            <p className="text-[10px] text-slate-400">Slowest</p>
                            <p className="text-sm font-semibold text-slate-700">{analytics.summary?.slowest_question_ms ? `${(analytics.summary.slowest_question_ms / 1000).toFixed(1)}s` : "N/A"}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className={`border-0 shadow-md ${
                      analytics.integrity?.risk_level === "high" ? "ring-2 ring-red-200" :
                      analytics.integrity?.risk_level === "medium" ? "ring-2 ring-amber-200" : ""
                    }`}>
                      <CardContent className="p-5">
                        <div className="flex items-center gap-3 mb-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            analytics.integrity?.risk_level === "high" ? "bg-red-100" :
                            analytics.integrity?.risk_level === "medium" ? "bg-amber-100" : "bg-emerald-100"
                          }`}>
                            <Shield className={`w-5 h-5 ${
                              analytics.integrity?.risk_level === "high" ? "text-red-600" :
                              analytics.integrity?.risk_level === "medium" ? "text-amber-600" : "text-emerald-600"
                            }`} />
                          </div>
                          <div>
                            <p className="text-xs text-slate-400 font-medium">Integrity Score</p>
                            <p className="text-xl font-bold text-slate-900">{analytics.integrity?.integrity_score ?? "N/A"}/100</p>
                          </div>
                        </div>
                        <div className="mt-2">
                          <Progress
                            value={analytics.integrity?.integrity_score ?? 0}
                            className="h-2"
                          />
                        </div>
                        <div className="flex items-center justify-between mt-3">
                          <Badge className={`text-xs ${
                            analytics.integrity?.risk_level === "high" ? "bg-red-100 text-red-700 border-0" :
                            analytics.integrity?.risk_level === "medium" ? "bg-amber-100 text-amber-700 border-0" :
                            "bg-emerald-100 text-emerald-700 border-0"
                          }`}>
                            {analytics.integrity?.risk_level === "high" ? "High Risk" :
                             analytics.integrity?.risk_level === "medium" ? "Medium Risk" : "Low Risk"}
                          </Badge>
                          <span className="text-xs text-slate-400">
                            {analytics.integrity?.tab_switch_count ?? 0} tab switches
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {analytics.per_question?.length > 0 && (
                    <Card className="border-0 shadow-md">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-semibold flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-400" />
                          Per-Question Breakdown
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-slate-100 bg-slate-50/50">
                                <th className="text-left py-3 px-4 font-medium text-slate-500">#</th>
                                <th className="text-left py-3 px-4 font-medium text-slate-500">Question</th>
                                <th className="text-center py-3 px-4 font-medium text-slate-500">Time</th>
                                <th className="text-center py-3 px-4 font-medium text-slate-500">Result</th>
                                <th className="text-center py-3 px-4 font-medium text-slate-500">Tab Switches</th>
                                <th className="text-center py-3 px-4 font-medium text-slate-500">Focus Lost</th>
                              </tr>
                            </thead>
                            <tbody>
                              {analytics.per_question.map((q: any, i: number) => (
                                <tr key={i} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                  <td className="py-3 px-4 text-slate-400 font-mono text-xs">{i + 1}</td>
                                  <td className="py-3 px-4 text-slate-700 max-w-[300px] truncate">{q.question_text || `Question ${i + 1}`}</td>
                                  <td className="py-3 px-4 text-center">
                                    <span className={`font-mono text-xs px-2 py-1 rounded ${
                                      q.response_time_ms > 60000 ? "bg-amber-50 text-amber-700" :
                                      q.response_time_ms < 5000 ? "bg-blue-50 text-blue-700" :
                                      "bg-slate-100 text-slate-600"
                                    }`}>
                                      {q.response_time_ms ? `${(q.response_time_ms / 1000).toFixed(1)}s` : "N/A"}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    {q.is_correct ? (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto" />
                                    ) : (
                                      <AlertCircle className="w-4 h-4 text-red-400 mx-auto" />
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    {q.tab_switches > 0 ? (
                                      <Badge className="bg-amber-100 text-amber-700 border-0 text-xs">{q.tab_switches}</Badge>
                                    ) : (
                                      <span className="text-slate-300 text-xs">0</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-center text-xs text-slate-500">
                                    {q.focus_lost_duration_ms ? `${(q.focus_lost_duration_ms / 1000).toFixed(1)}s` : "—"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {analytics.integrity?.tab_switch_count > 0 && (
                    <Card className="border-0 shadow-md border-l-4 border-l-amber-400">
                      <CardContent className="p-5">
                        <div className="flex items-start gap-3">
                          <Eye className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                          <div>
                            <h4 className="font-semibold text-slate-900 text-sm mb-1">Integrity Notice</h4>
                            <p className="text-sm text-slate-600">
                              This candidate switched tabs {analytics.integrity.tab_switch_count} time{analytics.integrity.tab_switch_count !== 1 ? "s" : ""} during the assessment.
                              {analytics.integrity.risk_level === "high" && " This is a significant number of tab switches and may indicate the candidate was looking up answers."}
                              {analytics.integrity.risk_level === "medium" && " Some tab switching was detected. Consider this alongside other assessment metrics."}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
