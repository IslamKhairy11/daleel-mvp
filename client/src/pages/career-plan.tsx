import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  ArrowLeft, Loader2, Target, TrendingUp, Award, BookOpen,
  CheckCircle2, Circle, ArrowRight, Rocket, MapPin, Calendar,
  Briefcase, Star, Lightbulb, Clock
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface CareerPlanPageProps {
  user: any;
  profile: any;
}

export default function CareerPlanPage({ user, profile }: CareerPlanPageProps) {
  const [targetRole, setTargetRole] = useState("BIM Director");

  const { data: careerPath, isLoading, refetch } = useQuery<any>({
    queryKey: ['/api/ai/career-path', profile?.id, targetRole],
    queryFn: async () => {
      const response = await fetch('/api/ai/career-path', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ profileId: profile?.id, targetRole }),
      });
      return response.json();
    },
    enabled: !!profile?.id,
  });

  const path = careerPath?.careerPath;
  const milestones = path?.milestones || [];
  const learningPlan = path?.learningPlan || [];
  const insights = path?.insights || [];

  const targetRoles = [
    "BIM Director",
    "BIM Manager",
    "Principal Engineer",
    "Technical Director",
    "Project Manager",
  ];

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600 mb-4" />
          <p className="text-muted-foreground">Generating your personalized career path...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Rocket className="h-8 w-8 text-teal-600" />
            Career Path Planner
          </h1>
          <p className="text-muted-foreground mt-1">
            AI-powered roadmap to achieve your career goals
          </p>
        </div>
      </div>

      <div className="mb-6 flex items-center gap-4">
        <span className="text-sm font-medium">Target Role:</span>
        <Select value={targetRole} onValueChange={(value) => { setTargetRole(value); refetch(); }}>
          <SelectTrigger className="w-[240px]" data-testid="select-target-role">
            <SelectValue placeholder="Select target role" />
          </SelectTrigger>
          <SelectContent>
            {targetRoles.map((role) => (
              <SelectItem key={role} value={role}>{role}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-teal-600" />
                Career Trajectory
              </CardTitle>
              <CardDescription>
                From {path?.currentPosition || "Current Role"} to {path?.targetPosition || targetRole}
                {path?.estimatedYears && ` • Estimated ${path.estimatedYears} years`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-teal-200" />
                
                <div className="relative pl-14 pb-8">
                  <div className="absolute left-4 w-4 h-4 rounded-full bg-green-500 ring-4 ring-green-100" />
                  <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                    <h4 className="font-semibold text-green-800">Current Position</h4>
                    <p className="text-green-700">{path?.currentPosition || "BIM Engineer"}</p>
                  </div>
                </div>

                {milestones.map((milestone: any, index: number) => (
                  <div key={index} className="relative pl-14 pb-8">
                    <div className="absolute left-4 w-4 h-4 rounded-full bg-teal-500 ring-4 ring-teal-100" />
                    <div className="bg-white rounded-lg p-4 border hover:border-teal-300 transition-colors">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge variant="outline" className="mb-2">
                            <Calendar className="h-3 w-3 mr-1" />
                            Year {milestone.year}
                          </Badge>
                          <h4 className="font-semibold">{milestone.title}</h4>
                        </div>
                      </div>
                      
                      {milestone.requirements?.length > 0 && (
                        <div className="mt-3">
                          <p className="text-sm font-medium text-muted-foreground mb-2">Requirements:</p>
                          <ul className="space-y-1">
                            {milestone.requirements.map((req: string, i: number) => (
                              <li key={i} className="text-sm flex items-start gap-2">
                                <Circle className="h-3 w-3 mt-1.5 flex-shrink-0" />
                                <span>{req}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {milestone.skills?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {milestone.skills.map((skill: string, i: number) => (
                            <Badge key={i} variant="secondary" className="text-xs">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                <div className="relative pl-14">
                  <div className="absolute left-4 w-4 h-4 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 ring-4 ring-teal-100" />
                  <div className="bg-teal-50 rounded-lg p-4 border border-teal-200">
                    <div className="flex items-center gap-2">
                      <Star className="h-5 w-5 text-teal-600" />
                      <h4 className="font-semibold text-teal-800">Target Position</h4>
                    </div>
                    <p className="text-teal-700">{path?.targetPosition || targetRole}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-teal-600" />
                Recommended Learning Path
              </CardTitle>
              <CardDescription>
                Courses and certifications to accelerate your career
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {learningPlan.map((item: any, index: number) => (
                  <div 
                    key={index}
                    className="flex items-center justify-between p-4 border rounded-lg hover:border-teal-300 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        item.priority === "high" ? "bg-red-100" : "bg-yellow-100"
                      }`}>
                        {item.priority === "high" ? (
                          <Award className="h-5 w-5 text-red-600" />
                        ) : (
                          <BookOpen className="h-5 w-5 text-yellow-600" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-medium">{item.course}</h4>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>{item.duration}</span>
                          <Badge variant={item.priority === "high" ? "destructive" : "secondary"} className="text-xs">
                            {item.priority} priority
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" data-testid={`button-start-course-${index}`}>
                      Start
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Lightbulb className="h-4 w-4" />
                AI Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {insights.map((insight: string, index: number) => (
                  <li key={index} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{insight}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Progress Tracking
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm">Skills Acquired</span>
                    <span className="text-sm font-medium">4/10</span>
                  </div>
                  <Progress value={40} className="h-2" />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm">Experience Progress</span>
                    <span className="text-sm font-medium">60%</span>
                  </div>
                  <Progress value={60} className="h-2" />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm">Certifications</span>
                    <span className="text-sm font-medium">2/5</span>
                  </div>
                  <Progress value={40} className="h-2" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href="/talent/courses" className="block">
                <Button variant="outline" className="w-full justify-start" data-testid="button-browse-courses">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Browse Courses
                </Button>
              </Link>
              <Link href="/ai-insights" className="block">
                <Button variant="outline" className="w-full justify-start" data-testid="button-skill-gap">
                  <Target className="h-4 w-4 mr-2" />
                  Skill Gap Analysis
                </Button>
              </Link>
              <Link href="/talent/matched-positions" className="block">
                <Button variant="outline" className="w-full justify-start" data-testid="button-job-matches">
                  <Briefcase className="h-4 w-4 mr-2" />
                  View Job Matches
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
