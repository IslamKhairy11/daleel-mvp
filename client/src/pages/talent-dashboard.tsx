import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import TalentProfile from "@/components/TalentProfile";
import CulturalAssessment from "@/components/CulturalAssessment";
import { CVUpload } from "@/components/CVUpload";
import { CareerDigitalTwinEditor } from "@/components/CareerDigitalTwinEditor";
import { CareerDigitalTwinProgress } from "@/components/CareerDigitalTwinProgress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Upload, Edit3, Shield, ArrowRight, Target, Sparkles, Brain, Briefcase } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";

interface TalentDashboardProps {
  user: any;
  profile: any;
  onProfileUpdate: (profile: any) => void;
}

export default function TalentDashboard({ user, profile, onProfileUpdate }: TalentDashboardProps) {
  const [showEditor, setShowEditor] = useState(false);
  
  const handleArchetypeUpdate = (archetype: string) => {
    onProfileUpdate({ ...profile, cultureArchetype: archetype });
  };

  const { data: talentData, isLoading } = useQuery<any>({
    queryKey: [`/api/talent/profile/${profile.id}`],
  });

  const handleCVUploadSuccess = async (url: string, parsedData?: any) => {
    setShowEditor(true);
    await queryClient.invalidateQueries({ queryKey: [`/api/talent/profile/${profile.id}`] });
  };

  const saveCareerTwinMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("PUT", `/api/talent/career-twin/${profile.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/talent/profile/${profile.id}`] });
      setShowEditor(false);
    },
  });

  const hasCVUploaded = talentData?.cvFileUrl;
  const hasCareerTwin = talentData?.careerDigitalTwin?.personal_info?.full_name;
  const isCareerTwinComplete = talentData?.careerDigitalTwin?.digital_twin_metadata?.is_complete;
  const discipline = talentData?.careerDigitalTwin?.professional_summary?.discipline;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8" data-tutorial="welcome">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold text-foreground">Talent Dashboard</h1>
          {isCareerTwinComplete && (
            <CheckCircle2 className="h-7 w-7 text-green-500" />
          )}
        </div>
        <p className="text-muted-foreground mt-2">
          Build your career digital twin, verify your skills with AI, and get matched with opportunities
        </p>
      </div>

      {(hasCareerTwin || showEditor || hasCVUploaded) && (
        <div className="mb-6" data-tutorial="progress-indicator">
          <CareerDigitalTwinProgress careerDigitalTwin={talentData?.careerDigitalTwin} />
        </div>
      )}

      <div className="mb-8" data-tutorial="career-twin-section">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Build Your Career Digital Twin
              {hasCareerTwin && <CheckCircle2 className="h-5 w-5 text-green-500" />}
            </CardTitle>
            <CardDescription>
              Upload your CV and create a comprehensive digital profile that goes beyond static resumes
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <CVUpload 
              profileId={profile.id} 
              onUploadSuccess={handleCVUploadSuccess}
              isUpdate={!!hasCVUploaded}
            />
            
            {(showEditor || hasCVUploaded || !isCareerTwinComplete) && (hasCareerTwin || hasCVUploaded || showEditor) ? (
              <CareerDigitalTwinEditor
                initialData={talentData?.careerDigitalTwin}
                onSave={(data) => saveCareerTwinMutation.mutateAsync(data)}
                isComplete={isCareerTwinComplete}
              />
            ) : hasCareerTwin && isCareerTwinComplete ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-8 w-8 text-green-500" />
                    <div>
                      <h3 className="font-semibold text-green-900 dark:text-green-100">
                        Career Digital Twin Complete
                      </h3>
                      <p className="text-sm text-green-700 dark:text-green-300">
                        Your professional profile is ready for employer matching
                      </p>
                    </div>
                  </div>
                  <Button
                    onClick={() => setShowEditor(true)}
                    variant="outline"
                    className="rounded-full"
                    data-testid="button-edit-career-twin"
                  >
                    <Edit3 className="mr-2 h-4 w-4" />
                    Edit Profile
                  </Button>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Professional Title</p>
                    <p className="font-semibold">{talentData?.careerDigitalTwin?.professional_summary?.title}</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Discipline</p>
                    <p className="font-semibold capitalize">{discipline}</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Experience</p>
                    <p className="font-semibold">
                      {talentData?.careerDigitalTwin?.professional_summary?.years_of_experience} years
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {hasCareerTwin && (
        <div className="space-y-6">
          <Card className="border-2 border-teal-200 bg-gradient-to-br from-teal-50/50 to-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-teal-600" />
                AI Skill Assessment
              </CardTitle>
              <CardDescription>
                Verify your skills through AI-generated real-world use cases. Strengthen your Career Digital Twin with verified credentials.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/talent/skill-assessment">
                  <Button className="bg-teal-600 hover:bg-teal-700 w-full sm:w-auto">
                    <Sparkles className="h-4 w-4 mr-2" />
                    Start AI Skill Assessment
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
                <Link href="/talent/role-verification">
                  <Button variant="outline" className="w-full sm:w-auto">
                    <Shield className="h-4 w-4 mr-2" />
                    Role Verification
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-6" data-tutorial="cultural-assessment">
              <CulturalAssessment 
                user={user} 
                profile={profile} 
                onArchetypeUpdate={handleArchetypeUpdate} 
              />
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Briefcase className="h-5 w-5 text-teal-600" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Link href="/job-matches">
                    <Button variant="outline" className="w-full justify-start">
                      <Target className="h-4 w-4 mr-2" />
                      View Job Matches
                    </Button>
                  </Link>
                  <Link href="/ai-insights">
                    <Button variant="outline" className="w-full justify-start">
                      <Brain className="h-4 w-4 mr-2" />
                      AI Career Insights
                    </Button>
                  </Link>
                  <Link href="/career-plan">
                    <Button variant="outline" className="w-full justify-start">
                      <Sparkles className="h-4 w-4 mr-2" />
                      Career Development Plan
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
