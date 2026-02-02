import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import TalentProfile from "@/components/TalentProfile";
import SkillAssessment from "@/components/SkillAssessment";
import CulturalAssessment from "@/components/CulturalAssessment";
import { CVUpload } from "@/components/CVUpload";
import { CareerDigitalTwinEditor } from "@/components/CareerDigitalTwinEditor";
import { CareerDigitalTwinProgress } from "@/components/CareerDigitalTwinProgress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Upload, Edit3, Shield, ArrowRight, Target } from "lucide-react";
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

  // Fetch talent data including career digital twin
  const { data: talentData, isLoading } = useQuery<any>({
    queryKey: [`/api/talent/profile/${profile.id}`],
  });

  const handleCVUploadSuccess = async (url: string, parsedData?: any) => {
    // After CV upload, show editor to review/edit career twin
    // If we have parsed data, it will be loaded from the query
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

  // Check if CV was uploaded (even if parsing failed)
  const hasCVUploaded = talentData?.cvFileUrl;
  const hasCareerTwin = talentData?.careerDigitalTwin?.personal_info?.full_name;
  const isCareerTwinComplete = talentData?.careerDigitalTwin?.digital_twin_metadata?.is_complete;
  const discipline = talentData?.careerDigitalTwin?.professional_summary?.discipline;

  // Check if talent should see skill assessments based on discipline
  const shouldShowSkillAssessment = discipline && ["mechanical", "electrical", "architectural", "structural"].includes(discipline);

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
          Build your career digital twin, verify your skills, and get matched with opportunities
        </p>
      </div>

      {/* Progress Indicator */}
      {(hasCareerTwin || showEditor || hasCVUploaded) && (
        <div className="mb-6" data-tutorial="progress-indicator">
          <CareerDigitalTwinProgress careerDigitalTwin={talentData?.careerDigitalTwin} />
        </div>
      )}

      {/* Career Digital Twin Section */}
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
            {/* CV Upload - Always visible */}
            <CVUpload 
              profileId={profile.id} 
              onUploadSuccess={handleCVUploadSuccess}
              isUpdate={!!hasCVUploaded}
            />
            
            {/* Career Digital Twin Editor or Summary */}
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

                {/* Summary of Career Twin */}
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

      {/* Assessments Section - Only show when career twin is complete */}
      {hasCareerTwin && (
        <div className="grid lg:grid-cols-2 gap-8">
          <div className="space-y-6" data-tutorial="cultural-assessment">
            <CulturalAssessment 
              user={user} 
              profile={profile} 
              onArchetypeUpdate={handleArchetypeUpdate} 
            />
          </div>

          <div className="space-y-6" data-tutorial="skill-verification">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-teal-600" />
                  Signal-Based Skill Verification
                </CardTitle>
                <CardDescription>
                  Verify your skills through scenario-based assessments and build your verified profile
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Our new verification system assesses your skills through professional scenarios, 
                  evidence submissions, and experience profiles. Build confidence scores that employers trust.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/talent/skill-verification">
                    <Button variant="outline" className="w-full gap-2">
                      <Shield className="h-4 w-4" />
                      Skill Verification
                    </Button>
                  </Link>
                  <Link href="/talent/role-verification">
                    <Button className="w-full gap-2 bg-teal-600 hover:bg-teal-700">
                      <Target className="h-4 w-4" />
                      Role Verification
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
            
            {shouldShowSkillAssessment && (
              <SkillAssessment 
                user={user} 
                profile={profile} 
                discipline={discipline}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
