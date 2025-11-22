import { BookOpen, Clock, Award, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function Courses() {
  const courses = [
    {
      id: 1,
      title: "Revit MEP Advanced Modeling",
      category: "Technical Skills",
      duration: "8 weeks",
      level: "Advanced",
      badge: "Revit Expert",
      description: "Master advanced MEP modeling techniques in Revit for complex building systems.",
      enrolled: 245,
    },
    {
      id: 2,
      title: "AutoCAD for AEC Professionals",
      category: "Technical Skills",
      duration: "6 weeks",
      level: "Intermediate",
      badge: "AutoCAD Pro",
      description: "Learn industry-standard drafting and design workflows in AutoCAD.",
      enrolled: 387,
    },
    {
      id: 3,
      title: "BIM Coordination Fundamentals",
      category: "Project Management",
      duration: "4 weeks",
      level: "Beginner",
      badge: "BIM Coordinator",
      description: "Understanding BIM workflows, clash detection, and model coordination.",
      enrolled: 412,
    },
    {
      id: 4,
      title: "Electrical Systems Design",
      category: "Engineering",
      duration: "10 weeks",
      level: "Advanced",
      badge: "Electrical Expert",
      description: "Comprehensive electrical design for commercial and residential buildings.",
      enrolled: 198,
    },
    {
      id: 5,
      title: "HVAC Load Calculations",
      category: "Engineering",
      duration: "5 weeks",
      level: "Intermediate",
      badge: "HVAC Specialist",
      description: "Master load calculations and system sizing for HVAC projects.",
      enrolled: 301,
    },
    {
      id: 6,
      title: "Construction Documentation",
      category: "Documentation",
      duration: "3 weeks",
      level: "Beginner",
      badge: "Documentation Pro",
      description: "Create professional construction documents and submittals.",
      enrolled: 456,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Professional Courses</h1>
          <p className="text-gray-600">Enhance your skills with industry-leading courses</p>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card data-testid="stat-available-courses">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Available Courses</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">24</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-enrolled-courses">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Your Enrolled</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">3</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-completed-courses">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">5</p>
            </CardContent>
          </Card>

          <Card data-testid="stat-badges-earned">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-600">Badges Earned</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">8</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <Card key={course.id} className="hover:shadow-lg transition" data-testid={`card-course-${course.id}`}>
              <CardHeader>
                <div className="flex justify-between items-start mb-2">
                  <Badge variant="secondary">{course.category}</Badge>
                  <Badge className="bg-purple-100 text-purple-700">{course.level}</Badge>
                </div>
                <CardTitle className="text-xl">{course.title}</CardTitle>
                <CardDescription>{course.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-600">
                    <Clock className="w-4 h-4 mr-2" />
                    <span>{course.duration}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Award className="w-4 h-4 mr-2" />
                    <span>Earn: {course.badge}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    <span>{course.enrolled} enrolled</span>
                  </div>
                  <Button className="w-full bg-purple-600 hover:bg-purple-700" data-testid={`button-enroll-${course.id}`}>
                    <BookOpen className="w-4 h-4 mr-2" />
                    Enroll Now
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
