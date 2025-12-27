import { useState } from "react";
import EmployerProfile from "@/components/EmployerProfile";
import JobPosting from "@/components/JobPosting";
import CandidateResults from "@/components/CandidateResults";
import CulturalAssessment from "@/components/CulturalAssessment";
import TalentInsights from "@/components/TalentInsights";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Briefcase } from "lucide-react";

interface EmployerDashboardProps {
  user: any;
  profile: any;
  onProfileUpdate: (profile: any) => void;
}

export default function EmployerDashboard({ user, profile, onProfileUpdate }: EmployerDashboardProps) {
  const [activeJobs, setActiveJobs] = useState<any[]>([]);
  const [selectedJob, setSelectedJob] = useState<any>(null);

  const handleJobPosted = (job: any) => {
    setActiveJobs(prev => [...prev, job]);
    setSelectedJob(job);
  };

  const handleArchetypeUpdate = (archetype: string) => {
    onProfileUpdate({ ...profile, cultureArchetype: archetype });
  };

  if (selectedJob) {
    return (
      <CandidateResults 
        job={selectedJob} 
        onBack={() => setSelectedJob(null)} 
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Employer Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Find and hire verified AEC talent
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <EmployerProfile 
            user={user} 
            profile={profile} 
            onProfileUpdate={onProfileUpdate} 
          />
          
          <JobPosting user={user} onJobPosted={handleJobPosted} />
          
          <TalentInsights />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Briefcase className="h-5 w-5 mr-2 text-primary" />
                Active Job Postings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeJobs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No active jobs yet</p>
              ) : (
                <div className="space-y-3">
                  {activeJobs.map((job) => (
                    <div 
                      key={job.id} 
                      className="p-3 border border-border rounded-lg cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelectedJob(job)}
                      data-testid={`card-job-${job.id}`}
                    >
                      <h4 className="font-medium">{job.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        {job.candidates?.length || 0} candidates found
                      </p>
                      <Badge variant="secondary" className="mt-1">
                        Active
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <CulturalAssessment 
            user={user} 
            profile={profile} 
            onArchetypeUpdate={handleArchetypeUpdate} 
          />
        </div>
      </div>
    </div>
  );
}
