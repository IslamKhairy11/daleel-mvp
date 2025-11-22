import { Users, Search, Filter, Star, MapPin, Briefcase, Award, Mail } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function TalentPool() {
  const talents = [
    {
      id: 1,
      name: "Khaled Ahmed",
      title: "Senior MEP Engineer",
      discipline: "Mechanical",
      location: "Dubai, UAE",
      yearsExperience: 9,
      matchScore: 95,
      verifiedSkills: ["Revit MEP", "HVAC Design", "AutoCAD"],
      culturalFit: "Innovator",
      availability: "Immediate",
      saved: true,
    },
    {
      id: 2,
      name: "Layla Hassan",
      title: "Electrical Design Engineer",
      discipline: "Electrical",
      location: "Riyadh, KSA",
      yearsExperience: 7,
      matchScore: 92,
      verifiedSkills: ["Electrical Design", "Power Systems", "Revit MEP"],
      culturalFit: "Analyst",
      availability: "2 weeks",
      saved: true,
    },
    {
      id: 3,
      name: "Youssef Ibrahim",
      title: "BIM Manager",
      discipline: "Architectural",
      location: "Cairo, Egypt",
      yearsExperience: 6,
      matchScore: 88,
      verifiedSkills: ["BIM 360", "Revit", "Coordination"],
      culturalFit: "Collaborator",
      availability: "1 month",
      saved: false,
    },
    {
      id: 4,
      name: "Nour Ali",
      title: "Structural Engineer",
      discipline: "Structural",
      location: "Abu Dhabi, UAE",
      yearsExperience: 5,
      matchScore: 86,
      verifiedSkills: ["ETABS", "SAP2000", "Structural Design"],
      culturalFit: "Analyst",
      availability: "Immediate",
      saved: true,
    },
    {
      id: 5,
      name: "Amira Mohamed",
      title: "Architect",
      discipline: "Architectural",
      location: "Dubai, UAE",
      yearsExperience: 8,
      matchScore: 84,
      verifiedSkills: ["Revit Architecture", "SketchUp", "Design"],
      culturalFit: "Innovator",
      availability: "2 weeks",
      saved: false,
    },
  ];

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Talent Pool</h1>
          <p className="text-gray-600">Browse verified career digital twins and discover top AEC talent</p>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card data-testid="stat-total-talents">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Total Talents</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">{talents.length}</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-saved-talents">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Saved</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">
                {talents.filter(t => t.saved).length}
              </p>
            </CardContent>
          </Card>

          <Card data-testid="stat-contacted">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Contacted</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">8</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-interviewed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Interviewed</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">12</p>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6" data-testid="card-search-filters">
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input 
                    placeholder="Search by name, skills, or discipline..." 
                    className="pl-10"
                    data-testid="input-search"
                  />
                </div>
              </div>
              <Button variant="outline" data-testid="button-filter">
                <Filter className="w-4 h-4 mr-2" />
                Filters
              </Button>
              <Button className="bg-purple-600 hover:bg-purple-700" data-testid="button-advanced-search">
                Advanced Search
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {talents.map((talent) => (
            <Card key={talent.id} className="hover:shadow-lg transition" data-testid={`card-talent-${talent.id}`}>
              <CardHeader>
                <div className="flex items-start gap-4">
                  <Avatar className="w-16 h-16">
                    <AvatarFallback className="bg-purple-100 text-purple-700 text-lg font-semibold">
                      {getInitials(talent.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <CardTitle className="text-2xl">{talent.name}</CardTitle>
                          <Badge 
                            className={
                              talent.matchScore >= 90 
                                ? "bg-green-100 text-green-700" 
                                : talent.matchScore >= 85 
                                ? "bg-blue-100 text-blue-700" 
                                : "bg-purple-100 text-purple-700"
                            }
                          >
                            {talent.matchScore}% Match
                          </Badge>
                          {talent.saved && (
                            <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                          )}
                        </div>
                        <CardDescription className="text-lg">{talent.title}</CardDescription>
                        <div className="flex gap-2 mt-2">
                          <Badge variant="outline">{talent.discipline}</Badge>
                          <Badge 
                            className={
                              talent.culturalFit === "Innovator" ? "bg-blue-100 text-blue-700" :
                              talent.culturalFit === "Collaborator" ? "bg-green-100 text-green-700" :
                              "bg-purple-100 text-purple-700"
                            }
                          >
                            {talent.culturalFit}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6 mb-4">
                  <div className="space-y-3">
                    <div className="flex items-center text-gray-700">
                      <MapPin className="w-5 h-5 mr-3 text-purple-600" />
                      <span className="text-sm">{talent.location}</span>
                    </div>
                    <div className="flex items-center text-gray-700">
                      <Briefcase className="w-5 h-5 mr-3 text-purple-600" />
                      <span className="text-sm">{talent.yearsExperience} years experience</span>
                    </div>
                    <div className="flex items-center text-gray-700">
                      <Users className="w-5 h-5 mr-3 text-purple-600" />
                      <span className="text-sm">Available: {talent.availability}</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <Award className="w-4 h-4 text-purple-600" />
                      Verified Skills
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {talent.verifiedSkills.map((skill, index) => (
                        <Badge key={index} className="bg-green-50 text-green-700 border-green-200">
                          {skill} ✓
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button className="flex-1 bg-purple-600 hover:bg-purple-700" data-testid={`button-view-profile-${talent.id}`}>
                    View Digital Twin
                  </Button>
                  <Button variant="outline" data-testid={`button-contact-${talent.id}`}>
                    <Mail className="w-4 h-4 mr-2" />
                    Contact
                  </Button>
                  {!talent.saved ? (
                    <Button variant="outline" data-testid={`button-save-${talent.id}`}>
                      <Star className="w-4 h-4 mr-2" />
                      Save
                    </Button>
                  ) : (
                    <Button variant="outline" className="text-yellow-600" data-testid={`button-unsave-${talent.id}`}>
                      <Star className="w-4 h-4 mr-2 fill-yellow-400" />
                      Saved
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Button variant="outline" size="lg" data-testid="button-load-more">
            Load More Talents
          </Button>
        </div>
      </div>
    </div>
  );
}
