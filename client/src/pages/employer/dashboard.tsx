import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Users, Briefcase, TrendingUp, Clock, ArrowUpRight, BarChart3, Sparkles, Target, Zap, Plus } from "lucide-react";

export default function EmployerDashboard() {
  const { data: jobs, isLoading: jobsLoading } = useQuery<any[]>({
    queryKey: ['/api/jobs'],
  });

  const { data: campaigns, isLoading: campaignsLoading } = useQuery<any[]>({
    queryKey: ['/api/campaigns'],
  });

  const totalJobs = jobs?.length || 0;
  const activeCampaigns = campaigns?.filter((c: any) => c.status === 'active')?.length || 0;
  const totalCampaigns = campaigns?.length || 0;
  const isLoading = jobsLoading || campaignsLoading;

  const kpis = [
    {
      title: "Active Jobs",
      value: totalJobs.toString(),
      icon: Briefcase,
      color: "from-blue-500 to-indigo-600",
      bg: "bg-blue-50",
      textColor: "text-blue-600"
    },
    {
      title: "Campaigns",
      value: totalCampaigns.toString(),
      icon: Target,
      color: "from-teal-500 to-emerald-600",
      bg: "bg-teal-50",
      textColor: "text-teal-600"
    },
    {
      title: "Active Campaigns",
      value: activeCampaigns.toString(),
      icon: TrendingUp,
      color: "from-violet-500 to-purple-600",
      bg: "bg-violet-50",
      textColor: "text-violet-600"
    },
    {
      title: "AI Engine",
      value: "Ready",
      icon: Zap,
      color: "from-amber-500 to-orange-600",
      bg: "bg-amber-50",
      textColor: "text-amber-600"
    },
  ];

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8 max-w-[1400px]">
        <div className="mb-8" data-tutorial="employer-welcome">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight" data-testid="text-dashboard-title">
                Dashboard
              </h1>
              <p className="text-sm text-gray-500 mt-1">Your hiring overview at a glance</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-teal-700 bg-teal-50 px-3 py-1.5 rounded-full border border-teal-100">
                <div className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500" />
                </div>
                <span className="font-medium">AI Active</span>
              </div>
              <Link href="/employer/campaigns">
                <Button size="sm" className="bg-[#1a1f2e] hover:bg-[#252b3d] text-white shadow-sm h-9">
                  <Plus className="h-3.5 w-3.5 mr-1.5" />
                  New Campaign
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8" data-tutorial="kpi-widgets">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="border-0 shadow-sm">
                <CardContent className="p-5">
                  <Skeleton className="h-4 w-24 mb-3" />
                  <Skeleton className="h-8 w-16 mb-2" />
                  <Skeleton className="h-3 w-20" />
                </CardContent>
              </Card>
            ))
          ) : (
            kpis.map((kpi) => (
              <Card key={kpi.title} className="border-0 shadow-sm hover:shadow-md transition-shadow group" data-testid={`kpi-${kpi.title.toLowerCase().replace(/\s+/g, '-')}`}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {kpi.title}
                    </span>
                    <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${kpi.color} flex items-center justify-center shadow-sm`}>
                      <kpi.icon className="h-4 w-4 text-white" />
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900 tracking-tight">{kpi.value}</div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-6">
          <Card className="lg:col-span-2 border-0 shadow-sm" data-testid="card-recent-jobs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold text-gray-900">Recent Job Posts</CardTitle>
                <Link href="/employer/job-posts">
                  <Button variant="ghost" size="sm" className="text-xs text-gray-500 hover:text-teal-600 -mr-2">
                    View all <ArrowUpRight className="h-3 w-3 ml-1" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {jobsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
                </div>
              ) : !jobs?.length ? (
                <div className="text-center py-12 bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
                  <Briefcase className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm font-medium text-gray-500">No job posts yet</p>
                  <p className="text-xs text-gray-400 mt-1 mb-4">Create your first job post to start receiving applications</p>
                  <Link href="/employer/job-posts">
                    <Button size="sm" variant="outline" className="text-xs">
                      <Plus className="h-3 w-3 mr-1" /> Create Job Post
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {jobs.slice(0, 5).map((job: any) => (
                    <Link key={job.id} href={`/employer/candidates/${job.id}`}>
                      <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors group">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-100 flex items-center justify-center">
                            <Briefcase className="h-4 w-4 text-teal-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 group-hover:text-teal-700 transition-colors">{job.title}</p>
                            <p className="text-xs text-gray-400">{job.location || 'Remote'}</p>
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-600 font-medium">
                          {job.status || 'Active'}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm" data-testid="card-campaigns-overview">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold text-gray-900">Campaigns</CardTitle>
                <Link href="/employer/campaigns">
                  <Button variant="ghost" size="sm" className="text-xs text-gray-500 hover:text-teal-600 -mr-2">
                    View all <ArrowUpRight className="h-3 w-3 ml-1" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {campaignsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
                </div>
              ) : !campaigns?.length ? (
                <div className="text-center py-12 bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
                  <Target className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm font-medium text-gray-500">No campaigns</p>
                  <p className="text-xs text-gray-400 mt-1 mb-4">Launch your first hiring campaign</p>
                  <Link href="/employer/campaigns">
                    <Button size="sm" variant="outline" className="text-xs">
                      <Plus className="h-3 w-3 mr-1" /> New Campaign
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {campaigns.slice(0, 5).map((campaign: any) => (
                    <Link key={campaign.id} href={`/employer/campaigns/${campaign.id}`}>
                      <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors group">
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${campaign.status === 'active' ? 'bg-emerald-500' : campaign.status === 'paused' ? 'bg-amber-500' : 'bg-gray-300'}`} />
                          <div>
                            <p className="text-sm font-medium text-gray-900 group-hover:text-teal-700 transition-colors">{campaign.title}</p>
                            <p className="text-xs text-gray-400 capitalize">{campaign.status || 'draft'}</p>
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-600">
                          {campaign.candidate_count || 0} candidates
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card data-testid="card-candidate-comparison" className="border-0 shadow-sm bg-gradient-to-br from-[#1a1f2e] to-[#252b3d] text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-48 h-48 bg-teal-500/10 rounded-full blur-[60px]" />
            <CardContent className="p-6 relative">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center">
                  <BarChart3 className="h-5 w-5 text-teal-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">Candidate Comparison</h3>
                  <p className="text-xs text-slate-400">Side-by-side skill analysis</p>
                </div>
              </div>
              <p className="text-sm text-slate-300 mb-5 leading-relaxed">
                Compare candidates with verified skill scores, role fit metrics, and AI-generated risk indicators.
              </p>
              <Link href="/employer/candidate-comparison">
                <Button className="bg-teal-500 hover:bg-teal-600 text-white shadow-lg shadow-teal-500/20 border-0">
                  Compare Candidates
                  <ArrowUpRight className="h-3.5 w-3.5 ml-1.5" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card data-testid="card-quick-actions" className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-teal-500" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <Link href="/employer/job-posts">
                  <div className="p-4 rounded-xl border border-gray-100 hover:border-teal-200 hover:bg-teal-50/30 transition-all cursor-pointer group">
                    <Briefcase className="h-5 w-5 text-gray-400 group-hover:text-teal-600 mb-2 transition-colors" />
                    <p className="text-sm font-medium text-gray-700 group-hover:text-teal-700">Post a Job</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">Create new position</p>
                  </div>
                </Link>
                <Link href="/employer/campaigns">
                  <div className="p-4 rounded-xl border border-gray-100 hover:border-violet-200 hover:bg-violet-50/30 transition-all cursor-pointer group">
                    <Target className="h-5 w-5 text-gray-400 group-hover:text-violet-600 mb-2 transition-colors" />
                    <p className="text-sm font-medium text-gray-700 group-hover:text-violet-700">New Campaign</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">Launch hiring drive</p>
                  </div>
                </Link>
                <Link href="/employer/ai-matches">
                  <div className="p-4 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all cursor-pointer group">
                    <Brain className="h-5 w-5 text-gray-400 group-hover:text-blue-600 mb-2 transition-colors" />
                    <p className="text-sm font-medium text-gray-700 group-hover:text-blue-700">AI Matches</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">View recommendations</p>
                  </div>
                </Link>
                <Link href="/employer/pipeline">
                  <div className="p-4 rounded-xl border border-gray-100 hover:border-amber-200 hover:bg-amber-50/30 transition-all cursor-pointer group">
                    <Kanban className="h-5 w-5 text-gray-400 group-hover:text-amber-600 mb-2 transition-colors" />
                    <p className="text-sm font-medium text-gray-700 group-hover:text-amber-700">Pipeline</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">Track candidates</p>
                  </div>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </EmployerLayout>
  );
}
