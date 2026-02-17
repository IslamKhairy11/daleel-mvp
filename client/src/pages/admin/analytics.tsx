import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart3, Users, Briefcase, Link2, MousePointer, Award,
  TrendingUp, CalendarDays, ArrowLeft, Globe, CheckCircle2,
  XCircle, FileText, Target, Brain, UserCheck, Activity
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Area, AreaChart
} from "recharts";

const COLORS = ["#0d9488", "#14b8a6", "#2dd4bf", "#5eead4", "#99f6e4"];

function MetricCard({ title, value, icon: Icon, subtitle, loading }: {
  title: string;
  value: number | string;
  icon: any;
  subtitle?: string;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-gray-500">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <p className="text-2xl font-bold text-gray-900">{value}</p>
            )}
            {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
          </div>
          <div className="h-12 w-12 rounded-full bg-teal-50 flex items-center justify-center">
            <Icon className="h-6 w-6 text-teal-600" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function OverviewTab() {
  const { data: metrics, isLoading: metricsLoading } = useQuery<any>({
    queryKey: ["/api/admin/platform-metrics"],
  });

  const { data: timeline, isLoading: timelineLoading } = useQuery<any>({
    queryKey: ["/api/admin/activity-timeline?days=30"],
  });

  const chartData = (() => {
    if (!timeline) return [];
    const dateMap: Record<string, { date: string; candidates: number; assessments: number }> = {};
    const days = 30;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      dateMap[key] = { date: key, candidates: 0, assessments: 0 };
    }
    timeline.daily_candidates?.forEach((d: any) => {
      if (dateMap[d.date]) dateMap[d.date].candidates = d.count;
    });
    timeline.daily_assessments?.forEach((d: any) => {
      if (dateMap[d.date]) dateMap[d.date].assessments = d.count;
    });
    return Object.values(dateMap).map(d => ({
      ...d,
      label: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    }));
  })();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Total Jobs" value={metrics?.total_jobs ?? 0} icon={Briefcase} loading={metricsLoading} />
        <MetricCard title="Total Candidates" value={metrics?.total_candidates ?? 0} icon={Users} loading={metricsLoading} />
        <MetricCard title="Assessments Completed" value={metrics?.total_assessments_completed ?? 0} icon={FileText} loading={metricsLoading} />
        <MetricCard title="Campaigns" value={metrics?.total_campaigns ?? 0} icon={Target} loading={metricsLoading} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Referral Links" value={metrics?.total_referral_links ?? 0} icon={Link2} loading={metricsLoading} />
        <MetricCard title="Link Clicks" value={metrics?.total_link_clicks ?? 0} icon={MousePointer} loading={metricsLoading} />
        <MetricCard title="Scored Candidates" value={metrics?.scored_candidates ?? 0} icon={Award} loading={metricsLoading} />
        <MetricCard
          title="New Candidates"
          value={metrics?.new_candidates_this_week ?? 0}
          icon={TrendingUp}
          subtitle={`${metrics?.new_candidates_this_month ?? 0} this month`}
          loading={metricsLoading}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Activity className="h-5 w-5 text-teal-600" />
            Activity Timeline (Last 30 Days)
          </CardTitle>
          <CardDescription>Daily new candidates and completed assessments</CardDescription>
        </CardHeader>
        <CardContent>
          {timelineLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11 }}
                  interval={Math.floor(chartData.length / 8)}
                />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="candidates" name="Candidates" stroke="#0d9488" fill="#ccfbf1" strokeWidth={2} />
                <Area type="monotone" dataKey="assessments" name="Assessments" stroke="#6366f1" fill="#e0e7ff" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-12">No activity data yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SEOHealthTab() {
  const { data, isLoading } = useQuery<any>({
    queryKey: ["/api/admin/seo-pages"],
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Indexed Pages" value={data?.total_indexed ?? 0} icon={Globe} loading={isLoading} />
        <MetricCard title="Total Pages" value={data?.total_pages ?? 0} icon={FileText} loading={isLoading} />
        <MetricCard title="Jobs with Descriptions" value={data?.jobs_with_descriptions ?? 0} icon={CheckCircle2} loading={isLoading}
          subtitle={`${data?.jobs_without_descriptions ?? 0} without`} />
        <MetricCard title="Active Referral Links" value={data?.active_referral_links ?? 0} icon={Link2} loading={isLoading} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Public-Facing Pages</CardTitle>
          <CardDescription>SEO status of all crawlable pages</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : data?.pages?.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Path</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Indexed</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Clicks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.pages.map((page: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell className="font-mono text-sm">{page.path}</TableCell>
                      <TableCell className="max-w-xs truncate text-sm">{page.title}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs capitalize">{page.type}</Badge>
                      </TableCell>
                      <TableCell>
                        {page.indexed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-gray-300" />
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge className={page.status === "live" || page.status === "active"
                          ? "bg-emerald-50 text-emerald-700 border-0"
                          : "bg-gray-100 text-gray-600 border-0"}>
                          {page.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-sm">{page.clicks ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-12">No pages found</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ReferralPerformanceTab() {
  const { data, isLoading } = useQuery<any>({
    queryKey: ["/api/admin/referral-analytics"],
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard title="Total Clicks" value={data?.total_clicks ?? 0} icon={MousePointer} loading={isLoading} />
        <MetricCard title="Total Conversions" value={data?.total_conversions ?? 0} icon={UserCheck} loading={isLoading} />
        <MetricCard title="Conversion Rate" value={`${data?.conversion_rate ?? 0}%`} icon={TrendingUp} loading={isLoading} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Referral Links</CardTitle>
          <CardDescription>Performance of all referral links</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : data?.links?.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Link</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead className="text-center">Clicks</TableHead>
                    <TableHead className="text-center">Conversions</TableHead>
                    <TableHead className="text-center">Conv. Rate</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.links.map((link: any) => {
                    const clicks = link.uses_count || 0;
                    const conversions = link.candidate_count || 0;
                    const rate = clicks > 0 ? ((conversions / clicks) * 100).toFixed(1) : "0.0";
                    return (
                      <TableRow key={link.id}>
                        <TableCell className="font-mono text-sm text-teal-600">
                          /refer/{link.slug || link.token}
                        </TableCell>
                        <TableCell className="text-sm font-medium">{link.job_title}</TableCell>
                        <TableCell className="text-center">{clicks}</TableCell>
                        <TableCell className="text-center">{conversions}</TableCell>
                        <TableCell className="text-center">{rate}%</TableCell>
                        <TableCell>
                          <Badge className={link.is_active
                            ? "bg-emerald-50 text-emerald-700 border-0"
                            : "bg-red-50 text-red-700 border-0"}>
                            {link.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {link.created_at ? new Date(link.created_at).toLocaleDateString() : "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-12">No referral links yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CandidatePipelineTab() {
  const { data: pipeline, isLoading } = useQuery<any[]>({
    queryKey: ["/api/admin/candidate-pipeline"],
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Users className="h-5 w-5 text-teal-600" />
          Candidate Pipeline by Job
        </CardTitle>
        <CardDescription>Breakdown of candidates at each stage per job posting</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : pipeline && pipeline.length > 0 ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job Title</TableHead>
                  <TableHead className="text-center">Total</TableHead>
                  <TableHead className="text-center">CV Parsed</TableHead>
                  <TableHead className="text-center">Assessed</TableHead>
                  <TableHead className="text-center">Scored</TableHead>
                  <TableHead className="text-center">High Potential</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pipeline.map((row: any) => (
                  <TableRow key={row.job_id}>
                    <TableCell className="font-medium">{row.job_title}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary">{row.total_candidates}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-blue-50 text-blue-700 border-0">{row.cv_parsed}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-amber-50 text-amber-700 border-0">{row.assessed}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-purple-50 text-purple-700 border-0">{row.scored}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-emerald-50 text-emerald-700 border-0">{row.high_potential}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-12">No pipeline data yet</p>
        )}
      </CardContent>
    </Card>
  );
}

function ScoreDistributionTab() {
  const { data, isLoading } = useQuery<any>({
    queryKey: ["/api/admin/score-distribution"],
  });

  const distributionData = data?.distribution
    ? Object.entries(data.distribution).map(([range, count]) => ({ range, count }))
    : [];

  const dimensionData = data?.dimension_averages
    ? [
        { dimension: "Technical", score: data.dimension_averages.technical },
        { dimension: "Behavioral", score: data.dimension_averages.behavioral },
        { dimension: "Experience", score: data.dimension_averages.experience },
        { dimension: "Cognitive", score: data.dimension_averages.cognitive },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-teal-600" />
              Score Distribution
            </CardTitle>
            <CardDescription>{data?.total_scored ?? 0} candidates scored</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : distributionData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={distributionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Candidates" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-12">No score data yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Brain className="h-5 w-5 text-teal-600" />
              Dimension Averages
            </CardTitle>
            <CardDescription>Average scores across all candidates</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : dimensionData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={dimensionData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <YAxis dataKey="dimension" type="category" width={90} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value: number) => [`${value}`, "Avg Score"]} />
                  <Bar dataKey="score" name="Average" fill="#14b8a6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-12">No dimension data yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Top Candidates</CardTitle>
          <CardDescription>Highest scoring candidates across all jobs</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : data?.scores?.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead className="text-center">Overall</TableHead>
                    <TableHead className="text-center">Technical</TableHead>
                    <TableHead className="text-center">Behavioral</TableHead>
                    <TableHead className="text-center">Experience</TableHead>
                    <TableHead className="text-center">Cognitive</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.scores.slice(0, 15).map((s: any, i: number) => {
                    const score = Number(s.final_potential_score || 0);
                    return (
                      <TableRow key={i}>
                        <TableCell className="font-medium text-gray-400">{i + 1}</TableCell>
                        <TableCell className="font-medium">{s.candidate_name}</TableCell>
                        <TableCell className="text-sm text-gray-500">{s.job_title}</TableCell>
                        <TableCell className="text-center">
                          <span className={`font-bold ${score >= 70 ? "text-emerald-600" : score >= 40 ? "text-amber-600" : "text-red-500"}`}>
                            {score.toFixed(0)}
                          </span>
                        </TableCell>
                        <TableCell className="text-center text-sm">{Number(s.technical_score || 0).toFixed(0)}</TableCell>
                        <TableCell className="text-center text-sm">{Number(s.behavioral_alignment || 0).toFixed(0)}</TableCell>
                        <TableCell className="text-center text-sm">{Number(s.experience_depth || 0).toFixed(0)}</TableCell>
                        <TableCell className="text-center text-sm">{Number(s.cognitive_score || 0).toFixed(0)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-12">No scored candidates yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/employer/dashboard">
              <Button variant="ghost" size="sm" className="text-gray-500 hover:text-gray-700">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
            </Link>
            <div className="h-6 w-px bg-gray-200" />
            <BarChart3 className="h-6 w-6 text-teal-600" />
            <h1 className="text-xl font-bold text-gray-900">Daleel.ai Admin Analytics</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-white border">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="seo">SEO Health</TabsTrigger>
            <TabsTrigger value="referrals">Referral Performance</TabsTrigger>
            <TabsTrigger value="pipeline">Candidate Pipeline</TabsTrigger>
            <TabsTrigger value="scores">Score Distribution</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <OverviewTab />
          </TabsContent>
          <TabsContent value="seo">
            <SEOHealthTab />
          </TabsContent>
          <TabsContent value="referrals">
            <ReferralPerformanceTab />
          </TabsContent>
          <TabsContent value="pipeline">
            <CandidatePipelineTab />
          </TabsContent>
          <TabsContent value="scores">
            <ScoreDistributionTab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
