import { Users, Mail, MapPin, Briefcase, Award, Plus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function TeamManagement() {
  const teamMembers = [
    {
      id: 1,
      name: "Ahmed Hassan",
      role: "Senior Electrical Engineer",
      department: "MEP Design",
      email: "ahmed.hassan@company.com",
      location: "Dubai, UAE",
      yearsExperience: 8,
      skills: ["Revit MEP", "AutoCAD", "Electrical Design", "Power Systems"],
      culturalFit: "Innovator",
      performance: "Excellent",
    },
    {
      id: 2,
      name: "Sara Mohamed",
      role: "BIM Coordinator",
      department: "Project Management",
      email: "sara.mohamed@company.com",
      location: "Riyadh, KSA",
      yearsExperience: 5,
      skills: ["BIM 360", "Navisworks", "Clash Detection", "Coordination"],
      culturalFit: "Collaborator",
      performance: "Excellent",
    },
    {
      id: 3,
      name: "Omar Ali",
      role: "HVAC Engineer",
      department: "Mechanical",
      email: "omar.ali@company.com",
      location: "Abu Dhabi, UAE",
      yearsExperience: 6,
      skills: ["HVAC Design", "HAP", "Load Calculations", "Revit MEP"],
      culturalFit: "Analyst",
      performance: "Good",
    },
    {
      id: 4,
      name: "Fatima Ibrahim",
      role: "Architect",
      department: "Design",
      email: "fatima.ibrahim@company.com",
      location: "Cairo, Egypt",
      yearsExperience: 4,
      skills: ["Revit Architecture", "SketchUp", "Rendering", "Design Development"],
      culturalFit: "Innovator",
      performance: "Excellent",
    },
    {
      id: 5,
      name: "Mohamed Khalil",
      role: "Structural Engineer",
      department: "Structural",
      email: "mohamed.khalil@company.com",
      location: "Dubai, UAE",
      yearsExperience: 7,
      skills: ["ETABS", "SAP2000", "Revit Structure", "Structural Design"],
      culturalFit: "Analyst",
      performance: "Good",
    },
  ];

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">Team Management</h1>
            <p className="text-gray-600">View and manage your current team members for future talent matching</p>
          </div>
          <Button className="bg-purple-600 hover:bg-purple-700" data-testid="button-add-member">
            <Plus className="w-4 h-4 mr-2" />
            Add Team Member
          </Button>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card data-testid="stat-team-size">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Team Size</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">{teamMembers.length}</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-departments">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Departments</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">5</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-avg-experience">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Avg. Experience</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">
                {Math.round(teamMembers.reduce((sum, member) => sum + member.yearsExperience, 0) / teamMembers.length)} yrs
              </p>
            </CardContent>
          </Card>

          <Card data-testid="stat-excellent-performers">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Excellent Performers</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">
                {teamMembers.filter(m => m.performance === "Excellent").length}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          {teamMembers.map((member) => (
            <Card key={member.id} className="hover:shadow-lg transition" data-testid={`card-member-${member.id}`}>
              <CardHeader>
                <div className="flex items-start gap-4">
                  <Avatar className="w-16 h-16">
                    <AvatarFallback className="bg-purple-100 text-purple-700 text-lg font-semibold">
                      {getInitials(member.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-2xl mb-1">{member.name}</CardTitle>
                        <CardDescription className="text-lg">{member.role}</CardDescription>
                        <div className="flex gap-2 mt-2">
                          <Badge variant="outline">{member.department}</Badge>
                          <Badge 
                            className={
                              member.culturalFit === "Innovator" ? "bg-blue-100 text-blue-700" :
                              member.culturalFit === "Collaborator" ? "bg-green-100 text-green-700" :
                              "bg-purple-100 text-purple-700"
                            }
                          >
                            {member.culturalFit}
                          </Badge>
                          <Badge 
                            className={
                              member.performance === "Excellent" ? "bg-green-100 text-green-700" :
                              "bg-blue-100 text-blue-700"
                            }
                          >
                            {member.performance}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center text-gray-700">
                      <Mail className="w-5 h-5 mr-3 text-purple-600" />
                      <span className="text-sm">{member.email}</span>
                    </div>
                    <div className="flex items-center text-gray-700">
                      <MapPin className="w-5 h-5 mr-3 text-purple-600" />
                      <span className="text-sm">{member.location}</span>
                    </div>
                    <div className="flex items-center text-gray-700">
                      <Briefcase className="w-5 h-5 mr-3 text-purple-600" />
                      <span className="text-sm">{member.yearsExperience} years experience</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <Award className="w-4 h-4 text-purple-600" />
                      Core Skills
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {member.skills.map((skill, index) => (
                        <Badge key={index} variant="secondary" className="bg-purple-50">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  <Button variant="outline" size="sm" data-testid={`button-view-profile-${member.id}`}>
                    View Full Profile
                  </Button>
                  <Button variant="outline" size="sm" data-testid={`button-match-similar-${member.id}`}>
                    Find Similar Talent
                  </Button>
                  <Button variant="outline" size="sm" data-testid={`button-edit-${member.id}`}>
                    Edit
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mt-8" data-testid="card-team-insights">
          <CardHeader>
            <CardTitle>Team Insights</CardTitle>
            <CardDescription>Use your team data to improve talent matching</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <h3 className="font-semibold mb-2">Cultural Fit Distribution</h3>
                <div className="text-sm text-gray-600">
                  <p>Innovators: 2 • Collaborators: 1 • Analysts: 2</p>
                </div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <h3 className="font-semibold mb-2">Top Skills in Team</h3>
                <div className="text-sm text-gray-600">
                  <p>Revit (80%) • Design (60%) • BIM (40%)</p>
                </div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <h3 className="font-semibold mb-2">Team Performance</h3>
                <div className="text-sm text-gray-600">
                  <p>Excellent: 60% • Good: 40%</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
