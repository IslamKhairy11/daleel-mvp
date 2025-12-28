import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  BarChart3, Users, MousePointer, Eye, 
  LogIn, LogOut, Calendar, ArrowUpRight, ArrowDownRight,
  Loader2, RefreshCw
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from "recharts";

const COLORS = ["#0d9488", "#14b8a6", "#2dd4bf", "#5eead4", "#99f6e4", "#ccfbf1"];

type AnalyticsSummary = {
  totalSessions: number;
  totalPageViews: number;
  totalEvents: number;
  uniqueVisitors: number;
  topPages: { path: string; views: number }[];
  topEvents: { eventType: string; elementId: string; count: number }[];
};

type PageView = {
  id: number;
  sessionId: string;
  path: string;
  title: string | null;
  viewedAt: string;
  duration: number | null;
  scrollDepth: number | null;
};

type EventRecord = {
  id: number;
  sessionId: string;
  eventType: string;
  eventCategory: string | null;
  elementId: string | null;
  elementText: string | null;
  elementPath: string | null;
  path: string | null;
  createdAt: string;
};

function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { toast } = useToast();

  const loginMutation = useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      return apiRequest("POST", "/api/admin/login", data);
    },
    onSuccess: () => {
      toast({ title: "Login successful" });
      onLogin();
    },
    onError: () => {
      toast({ title: "Login failed", description: "Invalid credentials", variant: "destructive" });
    },
  });

  const setupMutation = useMutation({
    mutationFn: async (data: { email: string; password: string; name: string }) => {
      return apiRequest("POST", "/api/admin/setup", data);
    },
    onSuccess: () => {
      toast({ title: "Admin account created", description: "You can now login" });
    },
    onError: (error: any) => {
      toast({ title: "Setup failed", description: error.message, variant: "destructive" });
    },
  });

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-teal-600" />
            Analytics Admin Portal
          </CardTitle>
          <CardDescription>Sign in to view site analytics</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@daleel.ai"
              data-testid="input-admin-email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              data-testid="input-admin-password"
            />
          </div>
          <div className="flex gap-2">
            <Button 
              className="flex-1 bg-teal-600 hover:bg-teal-700"
              onClick={() => loginMutation.mutate({ email, password })}
              disabled={loginMutation.isPending}
              data-testid="button-admin-login"
            >
              {loginMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4 mr-2" />}
              Sign In
            </Button>
            <Button 
              variant="outline"
              onClick={() => setupMutation.mutate({ email, password, name: "Admin" })}
              disabled={setupMutation.isPending}
              data-testid="button-admin-setup"
            >
              {setupMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Setup"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ 
  title, value, icon: Icon, change, loading 
}: { 
  title: string; 
  value: number | string;
  icon: any;
  change?: number;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-24 mt-1" />
            ) : (
              <p className="text-2xl font-bold text-gray-900">{value}</p>
            )}
          </div>
          <div className="h-12 w-12 rounded-full bg-teal-100 flex items-center justify-center">
            <Icon className="h-6 w-6 text-teal-600" />
          </div>
        </div>
        {change !== undefined && (
          <div className="flex items-center mt-2 text-sm">
            {change >= 0 ? (
              <ArrowUpRight className="h-4 w-4 text-green-500" />
            ) : (
              <ArrowDownRight className="h-4 w-4 text-red-500" />
            )}
            <span className={change >= 0 ? "text-green-600" : "text-red-600"}>
              {Math.abs(change)}% from last period
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AnalyticsDashboard() {
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "90d">("30d");
  const { toast } = useToast();

  const getDateRange = () => {
    const end = new Date();
    const start = new Date();
    if (dateRange === "7d") start.setDate(end.getDate() - 7);
    else if (dateRange === "30d") start.setDate(end.getDate() - 30);
    else start.setDate(end.getDate() - 90);
    return { startDate: start.toISOString(), endDate: end.toISOString() };
  };

  const { startDate, endDate } = getDateRange();

  const { data: summary, isLoading: summaryLoading, refetch: refetchSummary } = useQuery<AnalyticsSummary>({
    queryKey: ["/api/admin/analytics/summary", startDate, endDate],
    queryFn: async () => {
      const res = await fetch(`/api/admin/analytics/summary?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`, {
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to fetch summary");
      return res.json();
    }
  });

  const { data: pageViews, isLoading: pageViewsLoading } = useQuery<PageView[]>({
    queryKey: ["/api/admin/analytics/pageviews", startDate, endDate],
    queryFn: async () => {
      const res = await fetch(`/api/admin/analytics/pageviews?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`, {
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to fetch page views");
      return res.json();
    }
  });

  const { data: events, isLoading: eventsLoading } = useQuery<EventRecord[]>({
    queryKey: ["/api/admin/analytics/events", startDate, endDate],
    queryFn: async () => {
      const res = await fetch(`/api/admin/analytics/events?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`, {
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to fetch events");
      return res.json();
    }
  });

  const logoutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/admin/logout"),
    onSuccess: () => {
      window.location.reload();
    },
  });

  const topPagesData = summary?.topPages?.map(p => ({
    name: p.path.length > 20 ? p.path.substring(0, 20) + "..." : p.path,
    views: p.views,
    fullPath: p.path,
  })) || [];

  const eventsByType = events?.reduce((acc, e) => {
    acc[e.eventType] = (acc[e.eventType] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  const eventTypeData = Object.entries(eventsByType).map(([name, value]) => ({ name, value }));

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BarChart3 className="h-6 w-6 text-teal-600" />
            <h1 className="text-xl font-bold text-gray-900">Daleel.ai Analytics</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
              {(["7d", "30d", "90d"] as const).map((range) => (
                <button
                  key={range}
                  onClick={() => setDateRange(range)}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${
                    dateRange === range
                      ? "bg-white text-teal-600 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                  data-testid={`button-range-${range}`}
                >
                  {range === "7d" ? "7 Days" : range === "30d" ? "30 Days" : "90 Days"}
                </button>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={() => refetchSummary()} data-testid="button-refresh">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => logoutMutation.mutate()} data-testid="button-admin-logout">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            title="Total Sessions"
            value={summary?.totalSessions.toLocaleString() || 0}
            icon={Users}
            loading={summaryLoading}
          />
          <StatCard
            title="Page Views"
            value={summary?.totalPageViews.toLocaleString() || 0}
            icon={Eye}
            loading={summaryLoading}
          />
          <StatCard
            title="Total Events"
            value={summary?.totalEvents.toLocaleString() || 0}
            icon={MousePointer}
            loading={summaryLoading}
          />
          <StatCard
            title="Unique Visitors"
            value={summary?.uniqueVisitors.toLocaleString() || 0}
            icon={Calendar}
            loading={summaryLoading}
          />
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="pageviews" data-testid="tab-pageviews">Page Views</TabsTrigger>
            <TabsTrigger value="events" data-testid="tab-events">Events</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Top Pages</CardTitle>
                  <CardDescription>Most visited pages in selected period</CardDescription>
                </CardHeader>
                <CardContent>
                  {summaryLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : topPagesData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={topPagesData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                        <Tooltip 
                          formatter={(value: number) => [value, "Views"]}
                          labelFormatter={(label, payload) => payload[0]?.payload?.fullPath || label}
                        />
                        <Bar dataKey="views" fill="#0d9488" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-gray-500 text-center py-12">No page views recorded yet</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Events by Type</CardTitle>
                  <CardDescription>Distribution of tracked events</CardDescription>
                </CardHeader>
                <CardContent>
                  {eventsLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : eventTypeData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={eventTypeData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {eventTypeData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-gray-500 text-center py-12">No events recorded yet</p>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Top Button Clicks</CardTitle>
                <CardDescription>Most clicked elements on the site</CardDescription>
              </CardHeader>
              <CardContent>
                {summaryLoading ? (
                  <Skeleton className="h-48 w-full" />
                ) : summary?.topEvents && summary.topEvents.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Element</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Clicks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {summary.topEvents.slice(0, 10).map((event, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">
                            <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                              {event.elementId || "unknown"}
                            </code>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{event.eventType}</Badge>
                          </TableCell>
                          <TableCell className="text-right">{event.count}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-gray-500 text-center py-8">No click events recorded yet</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pageviews">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Page View Log</CardTitle>
                <CardDescription>Recent page views with details</CardDescription>
              </CardHeader>
              <CardContent>
                {pageViewsLoading ? (
                  <Skeleton className="h-96 w-full" />
                ) : pageViews && pageViews.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Path</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Session</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead>Scroll</TableHead>
                          <TableHead>Time</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pageViews.slice(0, 50).map((pv) => (
                          <TableRow key={pv.id}>
                            <TableCell className="font-medium">{pv.path}</TableCell>
                            <TableCell className="max-w-xs truncate">{pv.title || "-"}</TableCell>
                            <TableCell>
                              <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                                {pv.sessionId.substring(0, 8)}...
                              </code>
                            </TableCell>
                            <TableCell>{pv.duration ? `${pv.duration}s` : "-"}</TableCell>
                            <TableCell>{pv.scrollDepth ? `${pv.scrollDepth}%` : "-"}</TableCell>
                            <TableCell className="text-gray-500 text-sm">
                              {new Date(pv.viewedAt).toLocaleString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-12">No page views recorded yet</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="events">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Event Log</CardTitle>
                <CardDescription>Tracked user interactions</CardDescription>
              </CardHeader>
              <CardContent>
                {eventsLoading ? (
                  <Skeleton className="h-96 w-full" />
                ) : events && events.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Event Type</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Element</TableHead>
                          <TableHead>Text</TableHead>
                          <TableHead>Page</TableHead>
                          <TableHead>Time</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {events.slice(0, 50).map((event) => (
                          <TableRow key={event.id}>
                            <TableCell>
                              <Badge variant="outline">{event.eventType}</Badge>
                            </TableCell>
                            <TableCell>{event.eventCategory || "-"}</TableCell>
                            <TableCell>
                              {event.elementId ? (
                                <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                                  {event.elementId}
                                </code>
                              ) : (
                                "-"
                              )}
                            </TableCell>
                            <TableCell className="max-w-xs truncate">
                              {event.elementText || "-"}
                            </TableCell>
                            <TableCell>{event.path || "-"}</TableCell>
                            <TableCell className="text-gray-500 text-sm">
                              {new Date(event.createdAt).toLocaleString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-12">No events recorded yet</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const { data: authStatus, isLoading } = useQuery<{ authenticated: boolean }>({
    queryKey: ["/api/admin/me"],
    retry: false,
  });

  const [isAuthenticated, setIsAuthenticated] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (!authStatus?.authenticated && !isAuthenticated) {
    return <AdminLogin onLogin={() => setIsAuthenticated(true)} />;
  }

  return <AnalyticsDashboard />;
}
