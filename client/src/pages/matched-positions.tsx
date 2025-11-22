import { Briefcase, MapPin, Building2, DollarSign, Clock, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function MatchedPositions() {
  const matches = [
    {
      id: 1,
      title: "Senior Electrical Engineer",
      company: "ABC Engineering Consultants",
      location: "Dubai, UAE",
      matchScore: 95,
      salary: "$80,000 - $100,000",
      experience: "5-8 years",
      postedDays: 3,
      skills: ["Revit MEP", "AutoCAD", "Electrical Design", "Power Systems"],
    },
    {
      id: 2,
      title: "MEP Coordinator",
      company: "XYZ Construction Group",
      location: "Riyadh, Saudi Arabia",
      matchScore: 88,
      salary: "$70,000 - $90,000",
      experience: "4-6 years",
      postedDays: 5,
      skills: ["BIM Coordination", "Navisworks", "Clash Detection"],
    },
    {
      id: 3,
      title: "BIM Specialist",
      company: "Design Plus Architects",
      location: "Cairo, Egypt",
      matchScore: 85,
      salary: "$60,000 - $75,000",
      experience: "3-5 years",
      postedDays: 7,
      skills: ["Revit Architecture", "Dynamo", "BIM 360"],
    },
    {
      id: 4,
      title: "HVAC Design Engineer",
      company: "Climate Control Solutions",
      location: "Abu Dhabi, UAE",
      matchScore: 82,
      salary: "$75,000 - $95,000",
      experience: "5-7 years",
      postedDays: 10,
      skills: ["HVAC Design", "Load Calculations", "HAP", "Revit MEP"],
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Matched Positions</h1>
          <p className="text-gray-600">AI-powered job matches based on your career digital twin</p>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card data-testid="stat-total-matches">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Total Matches</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">{matches.length}</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-high-matches">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">High Match (&gt;90%)</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-green-600">
                {matches.filter(m => m.matchScore >= 90).length}
              </p>
            </CardContent>
          </Card>

          <Card data-testid="stat-applications">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Applications Sent</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">12</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-interviews">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Interviews</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">3</p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {matches.map((match) => (
            <Card key={match.id} className="hover:shadow-lg transition" data-testid={`card-match-${match.id}`}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <CardTitle className="text-2xl">{match.title}</CardTitle>
                      <Badge 
                        className={
                          match.matchScore >= 90 
                            ? "bg-green-100 text-green-700" 
                            : match.matchScore >= 85 
                            ? "bg-blue-100 text-blue-700" 
                            : "bg-purple-100 text-purple-700"
                        }
                        data-testid={`badge-match-score-${match.id}`}
                      >
                        {match.matchScore}% Match
                      </Badge>
                    </div>
                    <CardDescription className="text-lg">{match.company}</CardDescription>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-500">Posted {match.postedDays} days ago</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  <div className="space-y-3">
                    <div className="flex items-center text-gray-700">
                      <MapPin className="w-5 h-5 mr-3 text-purple-600" />
                      <span>{match.location}</span>
                    </div>
                    <div className="flex items-center text-gray-700">
                      <DollarSign className="w-5 h-5 mr-3 text-purple-600" />
                      <span>{match.salary}</span>
                    </div>
                    <div className="flex items-center text-gray-700">
                      <Clock className="w-5 h-5 mr-3 text-purple-600" />
                      <span>{match.experience} experience</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Required Skills:</h4>
                    <div className="flex flex-wrap gap-2">
                      {match.skills.map((skill, index) => (
                        <Badge key={index} variant="outline" className="bg-purple-50">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button className="flex-1 bg-purple-600 hover:bg-purple-700" data-testid={`button-apply-${match.id}`}>
                    Apply Now
                  </Button>
                  <Button variant="outline" data-testid={`button-save-${match.id}`}>
                    Save for Later
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
