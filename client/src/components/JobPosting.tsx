import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Briefcase } from "lucide-react";
import { AEC_SKILLS } from "@/lib/supabase";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface JobPostingProps {
  user: any;
  onJobPosted: (job: any) => void;
}

export default function JobPosting({ user, onJobPosted }: JobPostingProps) {
  const [formData, setFormData] = useState({
    title: "",
    requiredExperience: "",
    requiredSkills: [] as string[],
  });
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSkillChange = (skill: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      requiredSkills: checked 
        ? [...prev.requiredSkills, skill]
        : prev.requiredSkills.filter(s => s !== skill)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast({
        title: "Validation Error",
        description: "Job title is required",
        variant: "destructive",
      });
      return;
    }

    if (formData.requiredSkills.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please select at least one required skill",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const jobData = {
        employerId: user.id,
        title: formData.title,
        requiredExperience: parseInt(formData.requiredExperience) || 0,
        requiredSkills: formData.requiredSkills,
      };

      const response = await apiRequest("POST", "/api/jobs", jobData);
      const job = await response.json();

      // Find matching candidates
      const candidatesResponse = await apiRequest("POST", `/api/jobs/${job.id}/candidates`, {
        requiredSkills: formData.requiredSkills,
        requiredExperience: parseInt(formData.requiredExperience) || 0,
      });
      const candidates = await candidatesResponse.json();

      onJobPosted({ ...job, candidates });

      toast({
        title: "Job Posted Successfully",
        description: `Found ${candidates.length} matching candidates`,
      });

      // Reset form
      setFormData({
        title: "",
        requiredExperience: "",
        requiredSkills: [],
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to post job",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Briefcase className="h-5 w-5 mr-2 text-accent" />
          Post New Job
        </CardTitle>
        <CardDescription>
          Define your requirements to find the perfect candidates
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Job Title</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Senior Architect"
              data-testid="input-job-title"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="experience">Required Experience (Years)</Label>
            <Input
              id="experience"
              type="number"
              min="0"
              max="30"
              value={formData.requiredExperience}
              onChange={(e) => setFormData(prev => ({ ...prev, requiredExperience: e.target.value }))}
              placeholder="e.g., 5"
              data-testid="input-required-experience"
            />
          </div>
          
          <div className="space-y-2">
            <Label>Required Skills</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {AEC_SKILLS.map((skill) => (
                <div key={skill} className="flex items-center space-x-2">
                  <Checkbox
                    id={`skill-${skill}`}
                    checked={formData.requiredSkills.includes(skill)}
                    onCheckedChange={(checked) => handleSkillChange(skill, checked as boolean)}
                    data-testid={`checkbox-skill-${skill.toLowerCase()}`}
                  />
                  <Label htmlFor={`skill-${skill}`} className="text-sm">
                    {skill}
                  </Label>
                </div>
              ))}
            </div>
          </div>
          
          <Button type="submit" disabled={isLoading} data-testid="button-post-job">
            {isLoading ? "Posting..." : "Post Job & Find Candidates"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
