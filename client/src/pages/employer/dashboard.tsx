import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Users, Briefcase, TrendingUp, Clock, ArrowUp, ArrowDown, BarChart3 } from "lucide-react";

export default function EmployerDashboard() {
  const kpis = [
    {
      title: "Total Applicants",
      value: "1,284",
      change: "+12.5%",
      trend: "up",
      icon: Users,
      description: "vs last month"
    },
    {
      title: "Open Jobs",
      value: "8",
      change: "+2",
      trend: "up",
      icon: Briefcase,
      description: "active positions"
    },
    {
      title: "Match Rate",
      value: "73%",
      change: "+5.2%",
      trend: "up",
      icon: TrendingUp,
      description: "AI matching accuracy"
    },
    {
      title: "Time to Hire",
      value: "18 days",
      change: "-3 days",
      trend: "up",
      icon: Clock,
      description: "average duration"
    },
  ];

  const recentActivities = [
    { type: "application", message: "New application for Senior MEP Engineer", time: "2 hours ago" },
    { type: "match", message: "AI found 5 new matches for BIM Coordinator", time: "4 hours ago" },
    { type: "interview", message: "Interview scheduled with Ahmed M.", time: "6 hours ago" },
    { type: "offer", message: "Offer accepted for Junior Architect position", time: "1 day ago" },
    { type: "screening", message: "AI screening completed for 12 candidates", time: "1 day ago" },
  ];

  const pipelineStats = [
    { stage: "Applied", count: 45, color: "bg-gray-400" },
    { stage: "AI Screened", count: 32, color: "bg-blue-400" },
    { stage: "Shortlisted", count: 18, color: "bg-yellow-400" },
    { stage: "Interviewing", count: 8, color: "bg-teal-400" },
    { stage: "Offer", count: 3, color: "bg-purple-400" },
    { stage: "Hired", count: 2, color: "bg-green-500" },
  ];

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8" data-tutorial="employer-welcome">
          <h1 className="text-3xl font-bold text-gray-900" data-testid="text-dashboard-title">
            Employer Dashboard
          </h1>
          <p className="text-gray-500 mt-1">Welcome back! Here's your hiring overview.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8" data-tutorial="kpi-widgets">
          {kpis.map((kpi) => (
            <Card key={kpi.title} className="hover:shadow-lg transition-shadow" data-testid={`kpi-${kpi.title.toLowerCase().replace(/\s+/g, '-')}`}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-500">
                  {kpi.title}
                </CardTitle>
                <div className="p-2 bg-teal-50 rounded-lg">
                  <kpi.icon className="h-4 w-4 text-teal-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">{kpi.value}</div>
                <div className="flex items-center mt-1 text-sm">
                  {kpi.trend === "up" ? (
                    <ArrowUp className="h-4 w-4 text-green-500 mr-1" />
                  ) : (
                    <ArrowDown className="h-4 w-4 text-red-500 mr-1" />
                  )}
                  <span className={kpi.trend === "up" ? "text-green-600" : "text-red-600"}>
                    {kpi.change}
                  </span>
                  <span className="text-gray-400 ml-1">{kpi.description}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2" data-testid="card-pipeline-overview">
            <CardHeader>
              <CardTitle>Pipeline Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pipelineStats.map((stage) => (
                  <div key={stage.stage} className="flex items-center gap-4">
                    <div className="w-28 text-sm font-medium text-gray-600">{stage.stage}</div>
                    <div className="flex-1 h-8 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${stage.color} rounded-full flex items-center justify-end pr-3 transition-all`}
                        style={{ width: `${(stage.count / 45) * 100}%` }}
                      >
                        <span className="text-xs font-medium text-white">{stage.count}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-recent-activity">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="w-2 h-2 mt-2 rounded-full bg-teal-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700">{activity.message}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mt-6">
          <Card data-testid="card-candidate-comparison" className="border-teal-200 bg-gradient-to-br from-teal-50/50 to-white">
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart3 className="h-5 w-5 mr-2 text-teal-600" />
                Candidate Comparison
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                Compare candidates side-by-side with verified skill scores, cultural fit metrics, and risk indicators.
              </p>
              <Link href="/employer/candidate-comparison">
                <Button className="bg-teal-600 hover:bg-teal-700 text-white">
                  Compare Candidates
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card data-testid="card-hiring-trends">
            <CardHeader>
              <CardTitle>Hiring Trends</CardTitle>
            </CardHeader>
            <CardContent className="h-64 flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg">
              <div className="text-center text-gray-400">
                <TrendingUp className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Monthly hiring trends chart</p>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-top-skills">
            <CardHeader>
              <CardTitle>Top Skills in Demand</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { skill: "Revit", demand: 92 },
                  { skill: "AutoCAD", demand: 85 },
                  { skill: "BIM Coordination", demand: 78 },
                  { skill: "MEP Design", demand: 72 },
                  { skill: "Project Management", demand: 65 },
                ].map((item) => (
                  <div key={item.skill} className="flex items-center gap-3">
                    <div className="w-24 text-sm font-medium text-gray-600">{item.skill}</div>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-500 rounded-full"
                        style={{ width: `${item.demand}%` }}
                      />
                    </div>
                    <div className="w-12 text-right text-sm text-gray-500">{item.demand}%</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </EmployerLayout>
  );
}
