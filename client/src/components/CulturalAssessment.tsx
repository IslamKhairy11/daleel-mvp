import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Brain, ExternalLink } from "lucide-react";
import { CULTURE_QUESTIONS } from "@/lib/supabase";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

interface CulturalAssessmentProps {
  user: any;
  profile: any;
  onArchetypeUpdate: (archetype: string) => void;
}

export default function CulturalAssessment({ user, profile, onArchetypeUpdate }: CulturalAssessmentProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleAnswerChange = (questionIndex: number, archetype: string) => {
    setAnswers(prev => ({ ...prev, [questionIndex]: archetype }));
  };

  const calculateArchetype = () => {
    const scores = { innovator: 0, collaborator: 0, analyst: 0 };
    
    Object.values(answers).forEach(archetype => {
      if (archetype in scores) {
        scores[archetype as keyof typeof scores]++;
      }
    });
    
    return Object.entries(scores).reduce((a, b) => scores[a[0] as keyof typeof scores] > scores[b[0] as keyof typeof scores] ? a : b)[0];
  };

  const submitAssessment = async () => {
    if (Object.keys(answers).length !== CULTURE_QUESTIONS.length) {
      toast({
        title: "Incomplete Assessment",
        description: "Please answer all questions before submitting.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    try {
      const archetype = calculateArchetype();
      
      await apiRequest("PUT", `/api/profile/${profile.id}`, {
        cultureArchetype: archetype,
      });

      onArchetypeUpdate(archetype);
      setIsModalOpen(false);
      setAnswers({});

      toast({
        title: "Assessment Completed",
        description: `Your cultural archetype: ${archetype.charAt(0).toUpperCase() + archetype.slice(1)}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save assessment results",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getArchetypeDescription = (archetype: string) => {
    switch (archetype) {
      case "innovator":
        return "Creative problem-solver who thrives on new challenges and breakthrough solutions";
      case "collaborator":
        return "Team-focused professional who excels at building consensus and fostering cooperation";
      case "analyst":
        return "Detail-oriented expert who ensures quality through systematic analysis and planning";
      default:
        return "";
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Brain className="h-5 w-5 mr-2 text-accent" />
            Cultural Fit Assessment
          </CardTitle>
          <CardDescription>
            Discover your work archetype to help employers find the perfect cultural match
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profile?.cultureArchetype ? (
            <div className="space-y-3">
              <div className="p-4 bg-accent/10 rounded-lg border border-accent/20">
                <h3 className="font-semibold text-accent capitalize" data-testid="text-culture-archetype">
                  {profile.cultureArchetype}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {getArchetypeDescription(profile.cultureArchetype)}
                </p>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => setIsModalOpen(true)}
                  data-testid="button-retake-assessment"
                >
                  Quick Assessment
                </Button>
                <Link href="/talent/cultural-assessment">
                  <Button data-testid="button-full-assessment">
                    <Brain className="mr-2 h-4 w-4" />
                    Full Assessment
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-muted-foreground">
                Take our cultural fit assessment to discover your work archetype and improve your matches.
              </p>
              <div className="flex gap-2">
                <Button 
                  variant="outline"
                  onClick={() => setIsModalOpen(true)}
                  data-testid="button-start-culture-assessment"
                >
                  Quick Assessment
                </Button>
                <Link href="/talent/cultural-assessment">
                  <Button data-testid="button-full-assessment">
                    <Brain className="mr-2 h-4 w-4" />
                    Full Assessment
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cultural Fit Assessment</DialogTitle>
            <DialogDescription>
              Answer these questions to discover your work archetype
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {CULTURE_QUESTIONS.map((question, index) => (
              <div key={index} className="space-y-3">
                <h3 className="font-semibold">
                  {index + 1}. {question.question}
                </h3>
                <RadioGroup
                  value={answers[index] || ""}
                  onValueChange={(value) => handleAnswerChange(index, value)}
                >
                  {question.options.map((option, optionIndex) => (
                    <div key={optionIndex} className="flex items-start space-x-2">
                      <RadioGroupItem 
                        value={option.archetype} 
                        id={`q${index}-${optionIndex}`}
                        data-testid={`radio-question-${index}-${optionIndex}`}
                      />
                      <Label 
                        htmlFor={`q${index}-${optionIndex}`} 
                        className="text-sm leading-relaxed cursor-pointer"
                      >
                        {option.text}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-4">
            <Button 
              variant="ghost" 
              onClick={() => setIsModalOpen(false)}
              data-testid="button-cancel-culture-assessment"
            >
              Cancel
            </Button>
            
            <Button 
              onClick={submitAssessment}
              disabled={isLoading || Object.keys(answers).length !== CULTURE_QUESTIONS.length}
              data-testid="button-submit-culture-assessment"
            >
              {isLoading ? "Submitting..." : "Complete Assessment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
