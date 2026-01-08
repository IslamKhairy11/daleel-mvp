import { useQuery } from "@tanstack/react-query";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Users, TrendingUp, Award, Briefcase, MapPin, Brain, 
  BarChart3, Activity, CheckCircle2, Clock
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, FunnelChart, Funnel, LabelList
} from "recharts";

interface AnalyticsData {
  overview: {
    totalTalent: number;
    activeLastWeek: number;
    activeLastMonth: number;
    avgProfileCompleteness: number;
    talentWithVerifiedSkills: number;
    totalVerifiedSkills: number;
    totalJobPostings: number;
    activeJobPostings: number;
  };
  skillsDistribution: { name: string; count: number }[];
  disciplinesDistribution: { name: string; count: number }[];
  locationsDistribution: { name: string; count: number }[];
  experienceLevels: { name: string; count: number }[];
  culturalArchetypes: { name: string; count: number }[];
  hiringFunnel: {
    totalPool: number;
    matched: number;
    shortlisted: number;
    interviewed: number;
    hired: number;
  };
  generatedAt: string;
}

const COLORS = ['#0d9488', '#14b8a6', '#2dd4bf', '#5eead4', '#99f6e4', '#ccfbf1'];
const DISCIPLINE_COLORS: Record<string, string> = {
  'mechanical': '#0d9488',
  'electrical': '#f59e0b',
  'architectural': '#6366f1',
  'structural': '#ef4444',
  'civil': '#84cc16',
};

export default function TalentAnalytics() {
  const { data: analytics, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ['/api/employer/talent-analytics'],
  });

  if (isLoading) {
    return (
      <EmployerLayout>
        <div className="p-6 lg:p-8 space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-80" />)}
          </div>
        </div>
      </EmployerLayout>
    );
  }

  if (error || !analytics) {
    return (
      <EmployerLayout>
        <div className="p-6 lg:p-8">
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">Failed to load analytics data. Please try again.</p>
          </Card>
        </div>
      </EmployerLayout>
    );
  }

  const { overview, skillsDistribution, disciplinesDistribution, locationsDistribution, experienceLevels, culturalArchetypes, hiringFunnel } = analytics;

  const funnelData = [
    { name: 'Total Pool', value: hiringFunnel.totalPool, fill: '#0d9488' },
    { name: 'Matched', value: hiringFunnel.matched, fill: '#14b8a6' },
    { name: 'Shortlisted', value: hiringFunnel.shortlisted, fill: '#2dd4bf' },
    { name: 'Interviewed', value: hiringFunnel.interviewed, fill: '#5eead4' },
    { name: 'Hired', value: hiringFunnel.hired, fill: '#99f6e4' },
  ];

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-analytics-title">
              Talent Analytics
            </h1>
            <p className="text-gray-500 mt-1">Comprehensive insights into your talent pool</p>
          </div>
          <Badge variant="outline" className="text-xs">
            <Clock className="h-3 w-3 mr-1" />
            Updated {new Date(analytics.generatedAt).toLocaleTimeString()}
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card data-testid="card-total-talent">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Talent Pool</p>
                  <p className="text-3xl font-bold text-teal-600">{overview.totalTalent}</p>
                </div>
                <div className="h-12 w-12 bg-teal-100 rounded-full flex items-center justify-center">
                  <Users className="h-6 w-6 text-teal-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <Activity className="h-4 w-4 mr-1 text-green-500" />
                <span className="text-green-600 font-medium">{overview.activeLastWeek}</span>
                <span className="text-muted-foreground ml-1">active this week</span>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-verified-skills">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Verified Skills</p>
                  <p className="text-3xl font-bold text-teal-600">{overview.totalVerifiedSkills}</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                  <Award className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <CheckCircle2 className="h-4 w-4 mr-1 text-green-500" />
                <span className="text-muted-foreground">
                  {overview.talentWithVerifiedSkills} talents with verified skills
                </span>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-profile-completeness">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Profile Completeness</p>
                  <p className="text-3xl font-bold text-teal-600">{overview.avgProfileCompleteness}%</p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <Progress value={overview.avgProfileCompleteness} className="mt-4 h-2" />
            </CardContent>
          </Card>

          <Card data-testid="card-job-postings">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Job Postings</p>
                  <p className="text-3xl font-bold text-teal-600">{overview.activeJobPostings}</p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-full flex items-center justify-center">
                  <Briefcase className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <span className="text-muted-foreground">
                  {overview.totalJobPostings} total job postings
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card data-testid="card-skills-distribution">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-teal-600" />
                Top Skills in Talent Pool
              </CardTitle>
              <CardDescription>Most common skills across all candidates</CardDescription>
            </CardHeader>
            <CardContent>
              {skillsDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={skillsDistribution.slice(0, 10)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0d9488" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  No skills data available
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-disciplines-distribution">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-teal-600" />
                Discipline Distribution
              </CardTitle>
              <CardDescription>Breakdown of talent by engineering discipline</CardDescription>
            </CardHeader>
            <CardContent>
              {disciplinesDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={disciplinesDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="count"
                      nameKey="name"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {disciplinesDistribution.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={DISCIPLINE_COLORS[entry.name.toLowerCase()] || COLORS[index % COLORS.length]} 
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  No discipline data available
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-experience-levels">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-teal-600" />
                Experience Levels
              </CardTitle>
              <CardDescription>Distribution of talent by years of experience</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={experienceLevels}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card data-testid="card-locations">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-teal-600" />
                Geographic Distribution
              </CardTitle>
              <CardDescription>Top locations of talent pool</CardDescription>
            </CardHeader>
            <CardContent>
              {locationsDistribution.length > 0 ? (
                <div className="space-y-4">
                  {locationsDistribution.slice(0, 8).map((loc, index) => (
                    <div key={loc.name} className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-teal-100 rounded-full flex items-center justify-center text-xs font-medium text-teal-700">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium">{loc.name}</span>
                          <span className="text-sm text-muted-foreground">{loc.count} talents</span>
                        </div>
                        <Progress 
                          value={(loc.count / locationsDistribution[0].count) * 100} 
                          className="h-2" 
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  No location data available
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card data-testid="card-hiring-funnel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-teal-600" />
                Hiring Funnel
              </CardTitle>
              <CardDescription>Track candidates through your hiring process</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {funnelData.map((stage, index) => {
                  const percentage = hiringFunnel.totalPool > 0 
                    ? Math.round((stage.value / hiringFunnel.totalPool) * 100) 
                    : 0;
                  const width = hiringFunnel.totalPool > 0 
                    ? Math.max(20, (stage.value / hiringFunnel.totalPool) * 100) 
                    : 20;
                  
                  return (
                    <div key={stage.name} className="flex items-center gap-4">
                      <div className="w-24 text-sm font-medium text-right">{stage.name}</div>
                      <div className="flex-1 relative">
                        <div 
                          className="h-10 rounded-lg flex items-center justify-center transition-all"
                          style={{ 
                            width: `${width}%`, 
                            backgroundColor: stage.fill,
                            minWidth: '60px'
                          }}
                        >
                          <span className="text-white font-bold text-sm">{stage.value}</span>
                        </div>
                      </div>
                      <div className="w-12 text-sm text-muted-foreground text-right">{percentage}%</div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-cultural-archetypes">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-teal-600" />
                Cultural Archetypes
              </CardTitle>
              <CardDescription>Distribution of work personality types</CardDescription>
            </CardHeader>
            <CardContent>
              {culturalArchetypes.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={culturalArchetypes}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      fill="#8884d8"
                      paddingAngle={2}
                      dataKey="count"
                      nameKey="name"
                    >
                      {culturalArchetypes.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  No cultural assessment data available
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </EmployerLayout>
  );
}
