import { useState } from "react";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { 
  User, Briefcase, GraduationCap, Award, Code, Brain, 
  Calendar, MapPin, Star, TrendingUp, Search, ChevronRight
} from "lucide-react";

export default function TalentInsights() {
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);

  const candidates = [
    {
      id: "1",
      name: "Ahmed Al-Rashid",
      title: "Senior Mechanical Engineer",
      avatar: "AR",
      matchScore: 94,
      location: "Dubai, UAE",
      experience: "8 years",
    },
    {
      id: "2",
      name: "Sara Mohammed",
      title: "BIM Specialist",
      avatar: "SM",
      matchScore: 89,
      location: "Riyadh, KSA",
      experience: "5 years",
    },
    {
      id: "3",
      name: "Omar Hassan",
      title: "Electrical Engineer",
      avatar: "OH",
      matchScore: 85,
      location: "Cairo, Egypt",
      experience: "6 years",
    },
  ];

  const digitalTwin = {
    skills: [
      { name: "Revit MEP", level: 95, verified: true },
      { name: "AutoCAD", level: 90, verified: true },
      { name: "HVAC Design", level: 88, verified: true },
      { name: "BIM Coordination", level: 85, verified: false },
      { name: "Project Management", level: 75, verified: false },
    ],
    timeline: [
      { year: "2024", event: "Promoted to Senior Engineer", type: "career" },
      { year: "2023", event: "Revit Professional Certification", type: "certification" },
      { year: "2022", event: "Led Dubai Mall Extension Project", type: "project" },
      { year: "2020", event: "Joined ABC Engineering", type: "career" },
      { year: "2018", event: "AutoCAD Certified Professional", type: "certification" },
      { year: "2016", event: "MSc Mechanical Engineering", type: "education" },
    ],
    culturalFit: {
      teamOrientation: 88,
      innovation: 82,
      adaptability: 90,
      communication: 85,
    },
    assessmentScores: {
      technical: 92,
      problemSolving: 88,
      communication: 85,
      leadership: 78,
    },
  };

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900" data-testid="text-insights-title">
            Talent Insights
          </h1>
          <p className="text-gray-500 mt-1">Deep dive into candidate digital twins and detailed profiles</p>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1">
            <Card data-testid="card-candidate-list">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Candidates</CardTitle>
                <div className="relative mt-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input placeholder="Search candidates..." className="pl-9" data-testid="input-search-candidates" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {candidates.map((candidate) => (
                  <div
                    key={candidate.id}
                    onClick={() => setSelectedCandidate(candidate)}
                    className={`p-3 rounded-lg cursor-pointer transition-colors ${
                      selectedCandidate?.id === candidate.id
                        ? "bg-teal-50 border border-teal-200"
                        : "hover:bg-gray-50 border border-transparent"
                    }`}
                    data-testid={`candidate-item-${candidate.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-teal-100 text-teal-700 text-sm">
                          {candidate.avatar}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{candidate.name}</p>
                        <p className="text-xs text-gray-500 truncate">{candidate.title}</p>
                      </div>
                      <Badge variant="outline" className="text-teal-600 border-teal-200 text-xs">
                        {candidate.matchScore}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-3">
            {!selectedCandidate ? (
              <Card className="h-full flex items-center justify-center min-h-[500px]">
                <CardContent className="text-center">
                  <User className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">Select a Candidate</h3>
                  <p className="text-gray-400 max-w-md">
                    Choose a candidate from the list to view their detailed digital twin profile
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-6" data-testid="digital-twin-view">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-6">
                      <Avatar className="h-20 w-20">
                        <AvatarFallback className="bg-teal-100 text-teal-700 text-2xl">
                          {selectedCandidate.avatar}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h2 className="text-2xl font-bold text-gray-900">{selectedCandidate.name}</h2>
                          <Badge className="bg-teal-100 text-teal-700">
                            <Star className="h-3 w-3 mr-1 fill-current" />
                            Verified
                          </Badge>
                        </div>
                        <p className="text-lg text-gray-600">{selectedCandidate.title}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {selectedCandidate.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <Briefcase className="h-4 w-4" />
                            {selectedCandidate.experience}
                          </span>
                        </div>
                      </div>
                      <div className="text-center p-4 bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl">
                        <div className="text-4xl font-bold text-teal-600">{selectedCandidate.matchScore}%</div>
                        <div className="text-sm text-teal-700">Match Score</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Tabs defaultValue="skills" className="w-full">
                  <TabsList className="w-full justify-start">
                    <TabsTrigger value="skills">
                      <Code className="h-4 w-4 mr-2" />
                      Skills
                    </TabsTrigger>
                    <TabsTrigger value="timeline">
                      <Calendar className="h-4 w-4 mr-2" />
                      Timeline
                    </TabsTrigger>
                    <TabsTrigger value="cultural">
                      <Brain className="h-4 w-4 mr-2" />
                      Cultural Fit
                    </TabsTrigger>
                    <TabsTrigger value="assessments">
                      <Award className="h-4 w-4 mr-2" />
                      Assessments
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="skills">
                    <Card>
                      <CardHeader>
                        <CardTitle>Skills Profile</CardTitle>
                        <CardDescription>Verified and self-reported skills with proficiency levels</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {digitalTwin.skills.map((skill) => (
                            <div key={skill.name} className="flex items-center gap-4">
                              <div className="w-40 flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-700">{skill.name}</span>
                                {skill.verified && (
                                  <Star className="h-3 w-3 text-teal-500 fill-current" />
                                )}
                              </div>
                              <div className="flex-1">
                                <Progress value={skill.level} className="h-2" />
                              </div>
                              <div className="w-12 text-right text-sm text-gray-500">{skill.level}%</div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="timeline">
                    <Card>
                      <CardHeader>
                        <CardTitle>Career Timeline</CardTitle>
                        <CardDescription>Professional journey and key milestones</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="relative">
                          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />
                          <div className="space-y-6">
                            {digitalTwin.timeline.map((event, index) => (
                              <div key={index} className="relative flex items-start gap-4 pl-10">
                                <div className={`absolute left-2.5 w-3 h-3 rounded-full ${
                                  event.type === 'career' ? 'bg-teal-500' :
                                  event.type === 'certification' ? 'bg-yellow-500' :
                                  event.type === 'project' ? 'bg-blue-500' :
                                  'bg-purple-500'
                                }`} />
                                <div className="flex-1 bg-gray-50 rounded-lg p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <Badge variant="outline" className="text-xs capitalize">
                                      {event.type}
                                    </Badge>
                                    <span className="text-sm text-gray-400">{event.year}</span>
                                  </div>
                                  <p className="text-sm font-medium text-gray-700">{event.event}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="cultural">
                    <Card>
                      <CardHeader>
                        <CardTitle>Cultural Fit Analysis</CardTitle>
                        <CardDescription>Assessment of workplace culture compatibility</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 gap-6">
                          {Object.entries(digitalTwin.culturalFit).map(([key, value]) => (
                            <div key={key} className="text-center p-6 bg-gray-50 rounded-xl">
                              <div className="text-4xl font-bold text-teal-600 mb-2">{value}%</div>
                              <div className="text-sm text-gray-600 capitalize">
                                {key.replace(/([A-Z])/g, ' $1').trim()}
                              </div>
                              <Progress value={value} className="h-2 mt-4" />
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="assessments">
                    <Card>
                      <CardHeader>
                        <CardTitle>Assessment Scores</CardTitle>
                        <CardDescription>Results from verified skill assessments</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 gap-6">
                          {Object.entries(digitalTwin.assessmentScores).map(([key, value]) => (
                            <div key={key} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
                                <span className="text-white text-lg font-bold">{value}</span>
                              </div>
                              <div>
                                <div className="text-sm font-medium text-gray-900 capitalize">
                                  {key.replace(/([A-Z])/g, ' $1').trim()}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {value >= 90 ? 'Excellent' : value >= 80 ? 'Good' : value >= 70 ? 'Average' : 'Needs Improvement'}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </div>
        </div>
      </div>
    </EmployerLayout>
  );
}
