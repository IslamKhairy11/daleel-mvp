import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Lock, Tag, ArrowLeft } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface CandidateResultsProps {
  job: any;
  onBack: () => void;
}

export default function CandidateResults({ job, onBack }: CandidateResultsProps) {
  const [isRevealed, setIsRevealed] = useState(job?.candidatesRevealed || false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  
  // Use real candidate data from job.candidates
  const candidates = job?.candidates || [];

  const revealCandidates = async () => {
    setIsLoading(true);
    
    try {
      await apiRequest("PUT", `/api/jobs/${job.id}/reveal`, {});
      
      setIsRevealed(true);
      
      toast({
        title: "Candidates Unlocked",
        description: "You can now view full candidate profiles and contact information.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to unlock candidates",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const getArchetypeColor = (archetype: string) => {
    switch (archetype) {
      case "innovator": return "bg-purple-100 text-purple-800";
      case "collaborator": return "bg-blue-100 text-blue-800";
      case "analyst": return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <Button 
          variant="ghost" 
          onClick={onBack} 
          className="mb-4"
          data-testid="button-back-to-dashboard"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>
        
        <h1 className="text-3xl font-bold text-foreground">Candidate Results</h1>
        <p className="text-muted-foreground mt-2">
          Top matches for "{job?.title}" - {candidates.length} candidates found
        </p>
      </div>

      {!isRevealed && (
        <div className="text-center mb-8 p-8 bg-gradient-to-r from-primary/10 to-accent/10 rounded-xl border border-primary/20">
          <Lock className="h-16 w-16 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-4">Unlock Top Candidates</h2>
          <p className="text-lg text-muted-foreground mb-6">
            {candidates.length} verified candidates match your requirements
          </p>
          <Button 
            onClick={revealCandidates}
            disabled={isLoading}
            className="bg-accent hover:bg-accent/90 text-accent-foreground py-3 px-8 rounded-lg font-bold text-lg"
            data-testid="button-unlock-candidates"
          >
            {isLoading ? "Processing..." : "Pay $150 to Reveal Candidates"}
          </Button>
        </div>
      )}

      <div className={`grid gap-6 ${!isRevealed ? 'blur-sm pointer-events-none' : ''}`}>
        {candidates.map((candidate: any, index: number) => (
          <Card key={candidate.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Avatar className="h-16 w-16">
                    <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
                      {getInitials(candidate.fullName || 'Unknown')}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div>
                    <h3 className="text-lg font-semibold" data-testid={`text-candidate-name-${index}`}>
                      {candidate.fullName || 'Unknown Candidate'}
                    </h3>
                    <p className="text-muted-foreground" data-testid={`text-candidate-experience-${index}`}>
                      {candidate.yearsExperience || 0} years experience
                    </p>
                    
                    <div className="flex items-center space-x-2 mt-2">
                      {candidate.verifiedSkills?.revit_L1?.status === "verified" && (
                        <Badge className="bg-green-100 text-green-800 border-green-200">
                          <Tag className="h-3 w-3 mr-1" />
                          Revit L1 Verified ({candidate.verifiedSkills.revit_L1.score}%)
                        </Badge>
                      )}
                      
                      {(candidate.skills || []).slice(0, 3).map((skill: string) => (
                        <Badge key={skill} variant="secondary">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="text-3xl font-bold text-green-600" data-testid={`text-match-score-${index}`}>
                    {candidate.matchScore || 85}%
                  </div>
                  <p className="text-sm text-muted-foreground">Match Score</p>
                  
                  <div className="mt-2">
                    {candidate.cultureArchetype && (
                      <Badge className={getArchetypeColor(candidate.cultureArchetype)}>
                        {candidate.cultureArchetype.charAt(0).toUpperCase() + candidate.cultureArchetype.slice(1)}
                      </Badge>
                    )}
                    <p className="text-sm text-muted-foreground mt-1">
                      {candidate.cultureFit || 85}% Culture Fit
                    </p>
                  </div>
                  
                  {isRevealed && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-3"
                      data-testid={`button-view-profile-${index}`}
                    >
                      View Profile
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
