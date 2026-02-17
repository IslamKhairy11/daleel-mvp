import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";
import { Lock, Eye, EyeOff } from "lucide-react";
import {
  BarChart3, Users, Briefcase, FileCheck, Link2, Brain, Building2,
  TrendingUp, Activity, Target, ArrowUpRight, ArrowDownRight,
  RefreshCw, ArrowLeft, Zap, CheckCircle2, Clock, AlertCircle,
  Globe, Layers, BarChart2, PieChart as PieChartIcon
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area, FunnelChart, Funnel,
  LabelList
} from "recharts";

const COLORS = ["#0d9488", "#14b8a6", "#2dd4bf", "#5eead4", "#f59e0b", "#ef4444", "#8b5cf6"];
const GRADIENT_COLORS = [
  { start: "#0d9488", end: "#14b8a6" },
  { start: "#f59e0b", end: "#fbbf24" },
  { start: "#3b82f6", end: "#60a5fa" },
  { start: "#8b5cf6", end: "#a78bfa" },
];

function StatCard({
  title, value, icon: Icon, subtitle, color = "teal", loading
}: {
  title: string;
  value: number | string;
  icon: any;
  subtitle?: string;
  color?: string;
  loading?: boolean;
}) {
  const colorClasses: Record<string, { bg: string; icon: string }> = {
    teal: { bg: "bg-teal-50", icon: "text-teal-600" },
    blue: { bg: "bg-blue-50", icon: "text-blue-600" },
    amber: { bg: "bg-amber-50", icon: "text-amber-600" },
    purple: { bg: "bg-purple-50", icon: "text-purple-600" },
    emerald: { bg: "bg-emerald-50", icon: "text-emerald-600" },
    red: { bg: "bg-red-50", icon: "text-red-600" },
  };
  const c = colorClasses[color] || colorClasses.teal;

  return (
    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-20 mt-1" />
            ) : (
              <p className="text-2xl font-bold text-slate-900 mt-1">{typeof value === 'number' ? value.toLocaleString() : value}</p>
            )}
            {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
          </div>
          <div className={`h-11 w-11 rounded-xl ${c.bg} flex items-center justify-center`}>
            <Icon className={`h-5 w-5 ${c.icon}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminAnalyticsPage() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(() => !!sessionStorage.getItem("daleel_admin_pw"));
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setError("");
    try {
      const res = await fetch("/api/admin/analytics/platform", {
        headers: { "x-admin-password": password },
      });
      if (res.ok) {
        sessionStorage.setItem("daleel_admin_pw", password);
        setAuthenticated(true);
      } else {
        setError("Incorrect password");
      }
    } catch {
      setError("Connection error");
    }
    setChecking(false);
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Card className="w-full max-w-sm border-0 shadow-lg">
          <CardContent className="pt-8 pb-8">
            <div className="text-center mb-6">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center mx-auto mb-4">
                <Lock className="h-7 w-7 text-white" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Analytics Dashboard</h2>
              <p className="text-sm text-slate-500 mt-1">Enter password to continue</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {error && <p className="text-sm text-red-500 text-center">{error}</p>}
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-teal-600 to-emerald-600"
                disabled={checking || !password}
              >
                {checking ? "Checking..." : "Access Dashboard"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <AnalyticsDashboard />;
}

function AnalyticsDashboard() {
  const [, setLocation] = useLocation();

  const adminFetch = async (url: string) => {
    const pw = sessionStorage.getItem("daleel_admin_pw") || "";
    const res = await fetch(url, { headers: { "x-admin-password": pw } });
    if (!res.ok) throw new Error("Failed to fetch");
    return res.json();
  };

  const { data: platform, isLoading: platformLoading, refetch: refetchPlatform } = useQuery<any>({
    queryKey: ["/api/admin/analytics/platform"],
    queryFn: () => adminFetch("/api/admin/analytics/platform"),
  });

  const { data: funnel, isLoading: funnelLoading } = useQuery<any>({
    queryKey: ["/api/admin/analytics/funnel"],
    queryFn: () => adminFetch("/api/admin/analytics/funnel"),
  });

  const { data: jobsPerf, isLoading: jobsLoading } = useQuery<any>({
    queryKey: ["/api/admin/analytics/jobs-performance"],
    queryFn: () => adminFetch("/api/admin/analytics/jobs-performance"),
  });

  const { data: timeline, isLoading: timelineLoading } = useQuery<any>({
    queryKey: ["/api/admin/analytics/candidates-timeline"],
    queryFn: () => adminFetch("/api/admin/analytics/candidates-timeline"),
  });

  const { data: assessmentStats, isLoading: assessmentLoading } = useQuery<any>({
    queryKey: ["/api/admin/analytics/assessment-stats"],
    queryFn: () => adminFetch("/api/admin/analytics/assessment-stats"),
  });

  const { data: referralData, isLoading: referralLoading } = useQuery<any>({
    queryKey: ["/api/admin/analytics/referral-links"],
    queryFn: () => adminFetch("/api/admin/analytics/referral-links"),
  });

  const { data: orgData, isLoading: orgLoading } = useQuery<any>({
    queryKey: ["/api/admin/analytics/organizations"],
    queryFn: () => adminFetch("/api/admin/analytics/organizations"),
  });

  const { data: activityData, isLoading: activityLoading } = useQuery<any>({
    queryKey: ["/api/admin/analytics/recent-activity"],
    queryFn: () => adminFetch("/api/admin/analytics/recent-activity"),
  });

  const overview = platform?.overview || {};
  const growth = platform?.growth || {};
  const funnelData = funnel?.funnel || [];
  const jobs = jobsPerf?.jobs || [];
  const timelineData = (timeline?.timeline || []).map((t: any) => ({
    date: new Date(t.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    count: t.count,
  }));
  const scoreDistribution = assessmentStats?.score_distribution || [];
  const dimAverages = assessmentStats?.dimension_averages || {};
  const completionRate = assessmentStats?.completion_rate || {};
  const referralLinks = referralData?.links || [];
  const orgs = orgData?.organizations || [];
  const recentCandidates = activityData?.recent_candidates || [];
  const recentAssessments = activityData?.recent_assessments || [];

  const completionPct = completionRate.total > 0
    ? Math.round((completionRate.completed / completionRate.total) * 100)
    : 0;

  const dimensionData = [
    { name: "Technical", value: Number(dimAverages.avg_technical) || 0 },
    { name: "Cognitive", value: Number(dimAverages.avg_cognitive) || 0 },
    { name: "Behavioral", value: Number(dimAverages.avg_behavioral) || 0 },
    { name: "Experience", value: Number(dimAverages.avg_experience) || 0 },
  ];

  const assessmentStatusData = [
    { name: "Completed", value: completionRate.completed || 0 },
    { name: "In Progress", value: completionRate.in_progress || 0 },
    { name: "Abandoned", value: completionRate.abandoned || 0 },
  ].filter(d => d.value > 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => setLocation("/employer/dashboard")}>
              <ArrowLeft className="w-4 h-4 mr-1" /> Dashboard
            </Button>
            <div className="h-6 w-px bg-slate-200" />
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-teal-600 to-emerald-600 flex items-center justify-center">
                <BarChart3 className="h-4 w-4 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">Daleel.ai Analytics</h1>
                <p className="text-xs text-slate-400">Founder Dashboard</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs text-teal-600 border-teal-200 bg-teal-50">
              <Globe className="w-3 h-3 mr-1" /> Live Data
            </Badge>
            <Button variant="outline" size="sm" onClick={() => refetchPlatform()}>
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatCard title="Organizations" value={overview.total_organizations || 0} icon={Building2} color="purple" loading={platformLoading} />
          <StatCard title="Team Members" value={overview.total_users || 0} icon={Users} subtitle={`+${growth.new_users_week || 0} this week`} color="blue" loading={platformLoading} />
          <StatCard title="Candidates" value={overview.total_candidates || 0} icon={Target} subtitle={`+${growth.new_candidates_week || 0} this week`} color="teal" loading={platformLoading} />
          <StatCard title="Job Postings" value={overview.total_jobs || 0} icon={Briefcase} color="amber" loading={platformLoading} />
          <StatCard title="Campaigns" value={overview.total_campaigns || 0} icon={Layers} color="emerald" loading={platformLoading} />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Assessments" value={overview.total_assessments || 0} icon={FileCheck} subtitle={`${completionPct}% completion rate`} color="blue" loading={platformLoading} />
          <StatCard title="Completed" value={overview.completed_assessments || 0} icon={CheckCircle2} color="emerald" loading={platformLoading} />
          <StatCard title="Referral Links" value={overview.total_referral_links || 0} icon={Link2} color="purple" loading={platformLoading} />
          <StatCard title="AI Reports" value={overview.total_reports || 0} icon={Brain} color="amber" loading={platformLoading} />
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-white border border-slate-200 p-1 shadow-sm">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="funnel">Conversion Funnel</TabsTrigger>
            <TabsTrigger value="jobs">Job Performance</TabsTrigger>
            <TabsTrigger value="assessments">Assessments</TabsTrigger>
            <TabsTrigger value="referrals">Referral Links</TabsTrigger>
            <TabsTrigger value="activity">Activity Feed</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-teal-600" />
                    Candidate Growth (90 days)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {timelineLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : timelineData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <AreaChart data={timelineData}>
                        <defs>
                          <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0d9488" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <Tooltip />
                        <Area type="monotone" dataKey="count" stroke="#0d9488" fill="url(#colorCount)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">No data yet</div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <PieChartIcon className="w-4 h-4 text-blue-600" />
                    Assessment Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {assessmentLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : assessmentStatusData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={assessmentStatusData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          fill="#8884d8"
                          paddingAngle={3}
                          dataKey="value"
                          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        >
                          {assessmentStatusData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">No assessments yet</div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-purple-600" />
                    Average Dimension Scores
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {assessmentLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : dimensionData.some(d => d.value > 0) ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={dimensionData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <Tooltip formatter={(value: number) => [`${value}%`, "Average"]} />
                        <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                          {dimensionData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">No scored candidates yet</div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Target className="w-4 h-4 text-amber-600" />
                    Score Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {assessmentLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : scoreDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={scoreDistribution} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <YAxis dataKey="range" type="category" width={130} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <Tooltip formatter={(value: number) => [value, "Candidates"]} />
                        <Bar dataKey="count" fill="#14b8a6" radius={[0, 8, 8, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">No scored candidates yet</div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-purple-600" />
                  Organizations
                </CardTitle>
              </CardHeader>
              <CardContent>
                {orgLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : orgs.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Organization</TableHead>
                        <TableHead className="text-center">Team Members</TableHead>
                        <TableHead className="text-center">Job Posts</TableHead>
                        <TableHead className="text-center">Campaigns</TableHead>
                        <TableHead>Created</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orgs.map((org: any) => (
                        <TableRow key={org.id}>
                          <TableCell className="font-medium">{org.name}</TableCell>
                          <TableCell className="text-center">{org.user_count}</TableCell>
                          <TableCell className="text-center">{org.job_count}</TableCell>
                          <TableCell className="text-center">{org.campaign_count}</TableCell>
                          <TableCell className="text-slate-500 text-sm">
                            {new Date(org.created_at).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-slate-400 text-center py-8">No organizations yet</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="funnel" className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="w-4 h-4 text-teal-600" />
                  Marketing & Conversion Funnel
                </CardTitle>
                <CardDescription>End-to-end candidate journey from link creation to AI report</CardDescription>
              </CardHeader>
              <CardContent>
                {funnelLoading ? (
                  <Skeleton className="h-96 w-full" />
                ) : funnelData.length > 0 ? (
                  <div className="space-y-3">
                    {funnelData.map((step: any, i: number) => {
                      const maxCount = Math.max(...funnelData.map((s: any) => s.count), 1);
                      const width = Math.max((step.count / maxCount) * 100, 8);
                      const prevCount = i > 0 ? funnelData[i - 1].count : step.count;
                      const conversionRate = prevCount > 0 ? ((step.count / prevCount) * 100).toFixed(1) : "100";
                      return (
                        <div key={step.stage} className="flex items-center gap-4">
                          <div className="w-44 text-right">
                            <p className="text-sm font-medium text-slate-700">{step.stage}</p>
                            {i > 0 && (
                              <p className="text-xs text-slate-400">{conversionRate}% from prev</p>
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="relative h-10 bg-slate-100 rounded-lg overflow-hidden">
                              <div
                                className="h-full rounded-lg flex items-center px-3 transition-all duration-500"
                                style={{
                                  width: `${width}%`,
                                  background: `linear-gradient(135deg, ${COLORS[i % COLORS.length]}, ${COLORS[(i + 1) % COLORS.length]})`,
                                }}
                              >
                                <span className="text-white text-sm font-bold">{step.count.toLocaleString()}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">No funnel data available yet</div>
                )}
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {funnelData.length >= 3 && (
                <>
                  <Card className="border-0 shadow-sm">
                    <CardContent className="pt-6 text-center">
                      <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Link → Registration</p>
                      <p className="text-3xl font-bold text-teal-600">
                        {funnelData[1]?.count > 0
                          ? ((funnelData[2]?.count / funnelData[1]?.count) * 100).toFixed(1)
                          : "0"}%
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Conversion Rate</p>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-sm">
                    <CardContent className="pt-6 text-center">
                      <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Registration → Assessment</p>
                      <p className="text-3xl font-bold text-blue-600">
                        {funnelData[2]?.count > 0
                          ? ((funnelData[4]?.count / funnelData[2]?.count) * 100).toFixed(1)
                          : "0"}%
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Completion Rate</p>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-sm">
                    <CardContent className="pt-6 text-center">
                      <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Assessment → Report</p>
                      <p className="text-3xl font-bold text-purple-600">
                        {funnelData[4]?.count > 0
                          ? ((funnelData[6]?.count / funnelData[4]?.count) * 100).toFixed(1)
                          : "0"}%
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Report Generation Rate</p>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          </TabsContent>

          <TabsContent value="jobs" className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-amber-600" />
                  Job Posting Performance
                </CardTitle>
                <CardDescription>Detailed metrics for each job posting</CardDescription>
              </CardHeader>
              <CardContent>
                {jobsLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : jobs.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Job Title</TableHead>
                          <TableHead className="text-center">Status</TableHead>
                          <TableHead className="text-center">Links</TableHead>
                          <TableHead className="text-center">Clicks</TableHead>
                          <TableHead className="text-center">Candidates</TableHead>
                          <TableHead className="text-center">Assessed</TableHead>
                          <TableHead className="text-center">Questions</TableHead>
                          <TableHead className="text-center">Avg Score</TableHead>
                          <TableHead>Created</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {jobs.map((job: any) => (
                          <TableRow key={job.id}>
                            <TableCell className="font-medium max-w-xs truncate">{job.title}</TableCell>
                            <TableCell className="text-center">
                              <Badge className={job.status === "active" ? "bg-emerald-50 text-emerald-700 border-0" : "bg-slate-100 text-slate-500 border-0"}>
                                {job.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">{job.link_count}</TableCell>
                            <TableCell className="text-center">{job.link_clicks}</TableCell>
                            <TableCell className="text-center font-medium">{job.candidate_count}</TableCell>
                            <TableCell className="text-center">{job.completed_assessments}</TableCell>
                            <TableCell className="text-center">{job.question_count}</TableCell>
                            <TableCell className="text-center">
                              {job.avg_score ? (
                                <span className={`font-bold ${Number(job.avg_score) >= 70 ? "text-emerald-600" : Number(job.avg_score) >= 40 ? "text-amber-600" : "text-red-500"}`}>
                                  {Number(job.avg_score).toFixed(1)}%
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </TableCell>
                            <TableCell className="text-slate-500 text-sm">
                              {new Date(job.created_at).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">No job postings yet</div>
                )}
              </CardContent>
            </Card>

            {jobs.length > 0 && (
              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Candidates per Job</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={jobs.slice(0, 10).map((j: any) => ({
                      name: j.title.length > 25 ? j.title.substring(0, 25) + "..." : j.title,
                      candidates: j.candidate_count,
                      assessed: j.completed_assessments,
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#94a3b8" angle={-20} textAnchor="end" height={70} />
                      <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                      <Tooltip />
                      <Bar dataKey="candidates" fill="#14b8a6" name="Candidates" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="assessed" fill="#3b82f6" name="Assessed" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="assessments" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <StatCard title="Total Sessions" value={completionRate.total || 0} icon={FileCheck} color="blue" loading={assessmentLoading} />
              <StatCard title="Completed" value={completionRate.completed || 0} icon={CheckCircle2} color="emerald" loading={assessmentLoading} />
              <StatCard title="In Progress" value={completionRate.in_progress || 0} icon={Clock} color="amber" loading={assessmentLoading} />
              <StatCard title="Abandoned" value={completionRate.abandoned || 0} icon={AlertCircle} color="red" loading={assessmentLoading} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Average Scores by Dimension</CardTitle>
                  <CardDescription>Platform-wide average across all scored candidates</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {dimensionData.map((dim, i) => (
                      <div key={dim.name}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-slate-700">{dim.name}</span>
                          <span className="text-sm font-bold" style={{ color: COLORS[i] }}>{dim.value}%</span>
                        </div>
                        <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${dim.value}%`, backgroundColor: COLORS[i] }}
                          />
                        </div>
                      </div>
                    ))}
                    {dimAverages.avg_overall && (
                      <div className="pt-3 border-t border-slate-100">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-slate-900">Overall Average</span>
                          <span className="text-lg font-bold text-teal-600">{dimAverages.avg_overall}%</span>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Score Distribution</CardTitle>
                  <CardDescription>How candidates are distributed across score ranges</CardDescription>
                </CardHeader>
                <CardContent>
                  {scoreDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={scoreDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={90}
                          paddingAngle={3}
                          dataKey="count"
                          nameKey="range"
                          label={({ range, percent }) => `${range} (${(percent * 100).toFixed(0)}%)`}
                        >
                          {scoreDistribution.map((_: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">No scored candidates yet</div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="referrals" className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-purple-600" />
                  Referral Link Performance
                </CardTitle>
                <CardDescription>Track which links are driving the most candidates</CardDescription>
              </CardHeader>
              <CardContent>
                {referralLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : referralLinks.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Job</TableHead>
                          <TableHead>Link Slug</TableHead>
                          <TableHead className="text-center">Uses</TableHead>
                          <TableHead className="text-center">Conversions</TableHead>
                          <TableHead className="text-center">Conv. Rate</TableHead>
                          <TableHead className="text-center">Status</TableHead>
                          <TableHead>Created</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {referralLinks.map((link: any) => {
                          const convRate = link.uses_count > 0
                            ? ((link.conversions / link.uses_count) * 100).toFixed(1)
                            : "0";
                          return (
                            <TableRow key={link.id}>
                              <TableCell className="font-medium max-w-xs truncate">{link.job_title}</TableCell>
                              <TableCell>
                                <code className="text-xs bg-slate-100 px-2 py-1 rounded font-mono">
                                  {link.slug || link.token?.substring(0, 12)}
                                </code>
                              </TableCell>
                              <TableCell className="text-center font-medium">{link.uses_count}</TableCell>
                              <TableCell className="text-center">{link.conversions}</TableCell>
                              <TableCell className="text-center">
                                <span className={`font-bold ${Number(convRate) >= 50 ? "text-emerald-600" : Number(convRate) >= 20 ? "text-amber-600" : "text-slate-400"}`}>
                                  {convRate}%
                                </span>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge className={link.is_active ? "bg-emerald-50 text-emerald-700 border-0" : "bg-red-50 text-red-700 border-0"}>
                                  {link.is_active ? "Active" : "Inactive"}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-slate-500 text-sm">
                                {new Date(link.created_at).toLocaleDateString()}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">No referral links created yet</div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Users className="w-4 h-4 text-teal-600" />
                    Recent Candidates
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {activityLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : recentCandidates.length > 0 ? (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {recentCandidates.map((c: any, i: number) => (
                        <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                          <div className="h-9 w-9 rounded-full bg-teal-100 flex items-center justify-center shrink-0">
                            <span className="text-sm font-bold text-teal-700">{(c.name || "?")[0].toUpperCase()}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{c.name}</p>
                            <p className="text-xs text-slate-400 truncate">{c.job_title || "Direct apply"}</p>
                          </div>
                          <p className="text-xs text-slate-400 shrink-0">
                            {new Date(c.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400">No candidates yet</div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-blue-600" />
                    Recent Assessments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {activityLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : recentAssessments.length > 0 ? (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {recentAssessments.map((a: any, i: number) => (
                        <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                          <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${
                            a.status === "completed" ? "bg-emerald-100" : a.status === "in_progress" ? "bg-amber-100" : "bg-slate-100"
                          }`}>
                            {a.status === "completed" ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : a.status === "in_progress" ? (
                              <Clock className="w-4 h-4 text-amber-600" />
                            ) : (
                              <AlertCircle className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{a.candidate_name}</p>
                            <p className="text-xs text-slate-400 truncate">{a.job_title || "Assessment"}</p>
                          </div>
                          <Badge className={
                            a.status === "completed" ? "bg-emerald-50 text-emerald-700 border-0 text-xs" :
                            a.status === "in_progress" ? "bg-amber-50 text-amber-700 border-0 text-xs" :
                            "bg-slate-100 text-slate-500 border-0 text-xs"
                          }>
                            {a.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400">No assessments yet</div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
