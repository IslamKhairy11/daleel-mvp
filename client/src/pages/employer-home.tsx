import { Briefcase, Plus, Users, Clock, CheckCircle2, XCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function EmployerHome() {
  const openPositions = [
    {
      id: 1,
      title: "Senior Electrical Engineer",
      department: "MEP Design",
      location: "Dubai, UAE",
      applicants: 24,
      shortlisted: 5,
      status: "Active",
      posted: "2 weeks ago",
      salary: "$80,000 - $100,000",
    },
    {
      id: 2,
      title: "BIM Coordinator",
      department: "Project Management",
      location: "Riyadh, KSA",
      applicants: 18,
      shortlisted: 3,
      status: "Active",
      posted: "1 week ago",
      salary: "$70,000 - $90,000",
    },
    {
      id: 3,
      title: "HVAC Design Engineer",
      department: "Mechanical",
      location: "Abu Dhabi, UAE",
      applicants: 31,
      shortlisted: 7,
      status: "Active",
      posted: "3 days ago",
      salary: "$75,000 - $95,000",
    },
    {
      id: 4,
      title: "Junior Architect",
      department: "Design",
      location: "Cairo, Egypt",
      applicants: 45,
      shortlisted: 10,
      status: "Active",
      posted: "5 days ago",
      salary: "$40,000 - $55,000",
    },
  ];

  const recentActivity = [
    { type: "application", message: "New application for Senior Electrical Engineer", time: "2 hours ago" },
    { type: "shortlist", message: "Candidate shortlisted for BIM Coordinator", time: "4 hours ago" },
    { type: "interview", message: "Interview scheduled for HVAC Design Engineer", time: "1 day ago" },
    { type: "offer", message: "Offer sent for Junior Architect position", time: "2 days ago" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">Open Positions</h1>
            <p className="text-gray-600">Manage your job postings and track applications</p>
          </div>
          <Button className="bg-purple-600 hover:bg-purple-700" data-testid="button-create-position">
            <Plus className="w-4 h-4 mr-2" />
            Create New Position
          </Button>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card data-testid="stat-active-positions">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Active Positions</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">{openPositions.length}</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-total-applicants">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Total Applicants</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">
                {openPositions.reduce((sum, pos) => sum + pos.applicants, 0)}
              </p>
            </CardContent>
          </Card>

          <Card data-testid="stat-shortlisted">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Shortlisted</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">
                {openPositions.reduce((sum, pos) => sum + pos.shortlisted, 0)}
              </p>
            </CardContent>
          </Card>

          <Card data-testid="stat-interviews">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Interviews This Week</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">8</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-bold mb-4">Your Open Positions</h2>
            <div className="space-y-4">
              {openPositions.map((position) => (
                <Card key={position.id} className="hover:shadow-lg transition" data-testid={`card-position-${position.id}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <CardTitle className="text-xl">{position.title}</CardTitle>
                          <Badge className="bg-green-100 text-green-700">{position.status}</Badge>
                        </div>
                        <CardDescription>
                          {position.department} • {position.location}
                        </CardDescription>
                      </div>
                      <div className="text-right text-sm text-gray-500">
                        Posted {position.posted}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-purple-600" />
                          <span className="text-sm">
                            <span className="font-semibold">{position.applicants}</span> applicants
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-green-600" />
                          <span className="text-sm">
                            <span className="font-semibold">{position.shortlisted}</span> shortlisted
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Briefcase className="w-4 h-4 text-purple-600" />
                          <span className="text-sm font-semibold">{position.salary}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button className="flex-1 bg-purple-600 hover:bg-purple-700" data-testid={`button-view-applicants-${position.id}`}>
                          View Applicants
                        </Button>
                        <Button variant="outline" data-testid={`button-edit-${position.id}`}>
                          Edit
                        </Button>
                        <Button variant="outline" data-testid={`button-close-${position.id}`}>
                          Close
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div>
            <Card data-testid="card-recent-activity">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-purple-600" />
                  Recent Activity
                </CardTitle>
                <CardDescription>Latest updates on your positions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentActivity.map((activity, index) => (
                    <div key={index} className="flex gap-3 p-3 bg-gray-50 rounded-lg" data-testid={`activity-${index}`}>
                      <div className={`w-2 h-2 mt-2 rounded-full ${
                        activity.type === "application" ? "bg-blue-500" :
                        activity.type === "shortlist" ? "bg-green-500" :
                        activity.type === "interview" ? "bg-purple-500" :
                        "bg-orange-500"
                      }`}></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{activity.message}</p>
                        <p className="text-xs text-gray-500">{activity.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="mt-4" data-testid="card-quick-stats">
              <CardHeader>
                <CardTitle>Quick Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Avg. Time to Hire</span>
                  <span className="font-semibold">28 days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Acceptance Rate</span>
                  <span className="font-semibold text-green-600">85%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Offers Pending</span>
                  <span className="font-semibold">3</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Positions Filled (MTD)</span>
                  <span className="font-semibold">5</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
