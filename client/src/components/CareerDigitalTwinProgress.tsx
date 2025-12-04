import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, Circle, AlertCircle } from "lucide-react";

interface ProgressSection {
  id: string;
  label: string;
  isComplete: boolean;
  weight: number;
}

interface CareerDigitalTwinProgressProps {
  careerDigitalTwin?: any;
}

export function CareerDigitalTwinProgress({ careerDigitalTwin }: CareerDigitalTwinProgressProps) {
  const { sections, totalProgress, motivationalMessage } = useMemo(() => {
    const data = careerDigitalTwin || {};
    
    const progressSections: ProgressSection[] = [
      {
        id: "personal_info",
        label: "Personal Information",
        isComplete: !!data.personal_info?.full_name && data.personal_info.full_name.trim().length > 0,
        weight: 15,
      },
      {
        id: "contact",
        label: "Contact Details",
        isComplete: !!data.personal_info?.contact?.email || !!data.personal_info?.contact?.linkedin,
        weight: 10,
      },
      {
        id: "professional_title",
        label: "Professional Title",
        isComplete: !!data.professional_summary?.title && data.professional_summary.title.trim().length > 0,
        weight: 15,
      },
      {
        id: "discipline",
        label: "Discipline Selection",
        isComplete: !!data.professional_summary?.discipline,
        weight: 15,
      },
      {
        id: "experience",
        label: "Years of Experience",
        isComplete: data.professional_summary?.years_of_experience !== undefined && 
                    data.professional_summary?.years_of_experience !== null,
        weight: 10,
      },
      {
        id: "skills",
        label: "Technical Skills",
        isComplete: 
          (data.skills?.technical_skills && Object.keys(data.skills.technical_skills).length > 0) ||
          (data.skills?.soft_skills && data.skills.soft_skills.length > 0),
        weight: 15,
      },
      {
        id: "certifications",
        label: "Certifications",
        isComplete: data.certifications && data.certifications.length > 0,
        weight: 10,
      },
      {
        id: "projects",
        label: "Project Portfolio",
        isComplete: data.projects && data.projects.length > 0,
        weight: 10,
      },
    ];

    const completedWeight = progressSections
      .filter((s) => s.isComplete)
      .reduce((sum, s) => sum + s.weight, 0);
    
    const totalWeight = progressSections.reduce((sum, s) => sum + s.weight, 0);
    const percentage = Math.round((completedWeight / totalWeight) * 100);

    let message = "";
    if (percentage === 0) {
      message = "Start building your career digital twin to unlock opportunities!";
    } else if (percentage < 30) {
      message = "Great start! Keep going to make your profile more discoverable.";
    } else if (percentage < 60) {
      message = "You're making progress! Add more details to stand out.";
    } else if (percentage < 90) {
      message = "Almost there! A few more sections to complete your profile.";
    } else if (percentage < 100) {
      message = "So close! Just one more step to complete your digital twin.";
    } else {
      message = "Your career digital twin is complete! You're ready for matching.";
    }

    return {
      sections: progressSections,
      totalProgress: percentage,
      motivationalMessage: message,
    };
  }, [careerDigitalTwin]);

  const strokeWidth = 8;
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (totalProgress / 100) * circumference;

  return (
    <Card className="border-2 border-dashed border-purple-200 dark:border-purple-900 bg-gradient-to-br from-purple-50/50 to-white dark:from-purple-950/50 dark:to-background">
      <CardContent className="pt-6">
        <div className="flex items-start gap-6">
          <div className="relative flex-shrink-0">
            <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke="currentColor"
                strokeWidth={strokeWidth}
                fill="none"
                className="text-gray-200 dark:text-gray-700"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke="currentColor"
                strokeWidth={strokeWidth}
                fill="none"
                strokeLinecap="round"
                style={{
                  strokeDasharray: circumference,
                  strokeDashoffset,
                  transition: "stroke-dashoffset 0.5s ease-in-out",
                }}
                className="text-purple-600 dark:text-purple-400"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <span className="text-2xl font-bold text-foreground">{totalProgress}%</span>
                <span className="block text-xs text-muted-foreground">Complete</span>
              </div>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              {totalProgress === 100 ? (
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              ) : totalProgress > 0 ? (
                <AlertCircle className="h-5 w-5 text-amber-500" />
              ) : (
                <Circle className="h-5 w-5 text-gray-400" />
              )}
              <span className="font-medium text-sm text-foreground">
                {motivationalMessage}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-4">
              {sections.map((section) => (
                <div
                  key={section.id}
                  className="flex items-center gap-2 text-sm"
                  data-testid={`progress-section-${section.id}`}
                >
                  {section.isComplete ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-gray-300 dark:text-gray-600 flex-shrink-0" />
                  )}
                  <span
                    className={
                      section.isComplete
                        ? "text-foreground"
                        : "text-muted-foreground"
                    }
                  >
                    {section.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
