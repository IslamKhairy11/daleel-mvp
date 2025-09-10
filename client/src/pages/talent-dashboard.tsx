import TalentProfile from "@/components/TalentProfile";
import SkillAssessment from "@/components/SkillAssessment";
import CulturalAssessment from "@/components/CulturalAssessment";

interface TalentDashboardProps {
  user: any;
  profile: any;
  onProfileUpdate: (profile: any) => void;
}

export default function TalentDashboard({ user, profile, onProfileUpdate }: TalentDashboardProps) {
  const handleArchetypeUpdate = (archetype: string) => {
    onProfileUpdate({ ...profile, cultureArchetype: archetype });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Talent Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Manage your career digital twin and skill verifications
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <TalentProfile 
            user={user} 
            profile={profile} 
            onProfileUpdate={onProfileUpdate} 
          />
          
          <CulturalAssessment 
            user={user} 
            profile={profile} 
            onArchetypeUpdate={handleArchetypeUpdate} 
          />
        </div>

        <div className="space-y-6">
          <SkillAssessment user={user} profile={profile} />
        </div>
      </div>
    </div>
  );
}
