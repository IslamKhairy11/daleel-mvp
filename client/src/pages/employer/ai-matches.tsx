import { useState } from "react";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Brain, Filter, Star, MapPin, Briefcase, GraduationCap, ChevronRight, Heart } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function AIMatches() {
  const [minSkillMatch, setMinSkillMatch] = useState([70]);
  const [selectedJob, setSelectedJob] = useState("all");
  const [experienceFilter, setExperienceFilter] = useState("all");

  const jobs = [
    { id: "1", title: "Senior MEP Engineer" },
    { id: "2", title: "BIM Coordinator" },
    { id: "3", title: "Junior Architect" },
  ];

  const candidates = [
    {
      id: "1",
      name: "Ahmed Al-Rashid",
      title: "Senior Mechanical Engineer",
      location: "Dubai, UAE",
      experience: "8 years",
      skillMatch: 94,
      cultureFit: 88,
      skills: ["Revit MEP", "AutoCAD", "HVAC Design", "BIM"],
      summary: "Experienced MEP engineer with expertise in HVAC systems and sustainable design. Strong track record in commercial and residential projects.",
      avatar: "AR",
      verified: true,
    },
    {
      id: "2",
      name: "Sara Mohammed",
      title: "BIM Specialist",
      location: "Riyadh, KSA",
      experience: "5 years",
      skillMatch: 89,
      cultureFit: 92,
      skills: ["Revit", "Navisworks", "BIM 360", "Dynamo"],
      summary: "Detail-oriented BIM specialist with experience in large-scale infrastructure projects. Expert in clash detection and coordination.",
      avatar: "SM",
      verified: true,
    },
    {
      id: "3",
      name: "Omar Hassan",
      title: "Electrical Engineer",
      location: "Cairo, Egypt",
      experience: "6 years",
      skillMatch: 85,
      cultureFit: 78,
      skills: ["Revit MEP", "Dialux", "ETAP", "AutoCAD Electrical"],
      summary: "Electrical engineer specializing in power distribution and lighting design. Experience with hospital and data center projects.",
      avatar: "OH",
      verified: false,
    },
    {
      id: "4",
      name: "Fatima Ali",
      title: "Junior Architect",
      location: "Abu Dhabi, UAE",
      experience: "3 years",
      skillMatch: 82,
      cultureFit: 95,
      skills: ["Revit Architecture", "SketchUp", "Lumion", "AutoCAD"],
      summary: "Creative architect with a passion for sustainable design. Strong visualization and presentation skills.",
      avatar: "FA",
      verified: true,
    },
  ];

  const filteredCandidates = candidates.filter(c => c.skillMatch >= minSkillMatch[0]);

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-ai-matches-title">
              AI Candidate Matches
            </h1>
            <p className="text-gray-500 mt-1">AI-powered candidate recommendations based on your job requirements</p>
          </div>
          <div className="flex items-center gap-2 text-teal-600">
            <Brain className="h-5 w-5" />
            <span className="text-sm font-medium">Powered by AI</span>
          </div>
        </div>

        <Card className="mb-6" data-testid="card-filters">
          <CardContent className="p-4">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-400" />
                <span className="text-sm font-medium text-gray-600">Filters:</span>
              </div>
              
              <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-gray-500">Job Position</label>
                  <Select value={selectedJob} onValueChange={setSelectedJob}>
                    <SelectTrigger data-testid="filter-job">
                      <SelectValue placeholder="All positions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Positions</SelectItem>
                      {jobs.map(job => (
                        <SelectItem key={job.id} value={job.id}>{job.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-gray-500">Experience Level</label>
                  <Select value={experienceFilter} onValueChange={setExperienceFilter}>
                    <SelectTrigger data-testid="filter-experience">
                      <SelectValue placeholder="Any experience" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Any Experience</SelectItem>
                      <SelectItem value="junior">0-3 years</SelectItem>
                      <SelectItem value="mid">3-6 years</SelectItem>
                      <SelectItem value="senior">6+ years</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-gray-500">Min Skill Match: {minSkillMatch}%</label>
                  <Slider
                    value={minSkillMatch}
                    onValueChange={setMinSkillMatch}
                    max={100}
                    min={50}
                    step={5}
                    className="mt-2"
                    data-testid="filter-skill-match"
                  />
                </div>

                <div className="flex items-end">
                  <Button variant="outline" size="sm" className="w-full" data-testid="button-clear-filters">
                    Clear Filters
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mb-4 text-sm text-gray-500">
          Showing {filteredCandidates.length} candidates
        </div>

        <div className="grid gap-4">
          {filteredCandidates.map((candidate) => (
            <Card key={candidate.id} className="hover:shadow-lg transition-shadow" data-testid={`card-candidate-${candidate.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start gap-6">
                  <Avatar className="h-16 w-16">
                    <AvatarFallback className="bg-teal-100 text-teal-700 text-xl font-semibold">
                      {candidate.avatar}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-lg font-semibold text-gray-900">{candidate.name}</h3>
                      {candidate.verified && (
                        <Badge className="bg-teal-100 text-teal-700">
                          <Star className="h-3 w-3 mr-1 fill-current" />
                          Verified
                        </Badge>
                      )}
                    </div>
                    <p className="text-gray-600">{candidate.title}</p>
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-4 w-4" />
                        {candidate.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Briefcase className="h-4 w-4" />
                        {candidate.experience}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-gray-600 line-clamp-2">{candidate.summary}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {candidate.skills.slice(0, 4).map((skill) => (
                        <Badge key={skill} variant="outline" className="bg-gray-50">
                          {skill}
                        </Badge>
                      ))}
                      {candidate.skills.length > 4 && (
                        <Badge variant="outline" className="bg-gray-50">
                          +{candidate.skills.length - 4} more
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 min-w-[180px]">
                    <div className="text-center p-3 bg-teal-50 rounded-lg">
                      <div className="text-2xl font-bold text-teal-600">{candidate.skillMatch}%</div>
                      <div className="text-xs text-gray-500">Skill Match</div>
                      <Progress value={candidate.skillMatch} className="h-1.5 mt-2" />
                    </div>
                    <div className="text-center p-3 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">{candidate.cultureFit}%</div>
                      <div className="text-xs text-gray-500">Culture Fit</div>
                      <Progress value={candidate.cultureFit} className="h-1.5 mt-2" />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button className="bg-teal-600 hover:bg-teal-700" data-testid={`button-view-profile-${candidate.id}`}>
                      View Profile
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                    <Button variant="outline" data-testid={`button-shortlist-${candidate.id}`}>
                      <Heart className="h-4 w-4 mr-2" />
                      Shortlist
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </EmployerLayout>
  );
}
