import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { User, X } from "lucide-react";
import { MENA_COUNTRIES, AEC_SKILLS } from "@/lib/supabase";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface TalentProfileProps {
  user: any;
  profile: any;
  onProfileUpdate: (profile: any) => void;
}

export default function TalentProfile({ user, profile, onProfileUpdate }: TalentProfileProps) {
  const [formData, setFormData] = useState({
    fullName: "",
    location: "",
    yearsExperience: "",
    portfolioUrl: "",
    skills: [] as string[],
  });
  const [newSkill, setNewSkill] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadTalentData();
  }, [profile]);

  const loadTalentData = async () => {
    if (!profile?.id) return;
    
    try {
      const response = await fetch(`/api/talent/profile/${profile.id}`);
      const talentData = await response.json();
      
      setFormData({
        fullName: profile.fullName || "",
        location: profile.location || "",
        yearsExperience: talentData.yearsExperience?.toString() || "",
        portfolioUrl: talentData.portfolioUrl || "",
        skills: talentData.skills || [],
      });
    } catch (error) {
      console.error("Failed to load talent data:", error);
    }
  };

  const addSkill = () => {
    if (newSkill.trim() && !formData.skills.includes(newSkill.trim())) {
      setFormData(prev => ({
        ...prev,
        skills: [...prev.skills, newSkill.trim()]
      }));
      setNewSkill("");
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter(skill => skill !== skillToRemove)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Update profile
      const profileUpdate = {
        fullName: formData.fullName,
        location: formData.location,
      };
      
      await apiRequest("PUT", `/api/profile/${profile.id}`, profileUpdate);

      // Update or create talent data
      const talentData = {
        profileId: profile.id,
        yearsExperience: parseInt(formData.yearsExperience) || 0,
        portfolioUrl: formData.portfolioUrl,
        skills: formData.skills,
      };

      const existingTalent = await fetch(`/api/talent/profile/${profile.id}`);
      const talentExists = await existingTalent.json();

      if (talentExists && Object.keys(talentExists).length > 0) {
        await apiRequest("PUT", `/api/talent/profile/${profile.id}`, talentData);
      } else {
        await apiRequest("POST", "/api/talent", talentData);
      }

      const updatedProfile = { ...profile, ...profileUpdate };
      onProfileUpdate(updatedProfile);

      toast({
        title: "Success",
        description: "Profile updated successfully!",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const calculateProgress = () => {
    const fields = [formData.fullName, formData.location, formData.yearsExperience, formData.portfolioUrl];
    const completed = fields.filter(field => field.trim() !== "").length + (formData.skills.length > 0 ? 1 : 0);
    return Math.round((completed / 5) * 100);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <User className="h-5 w-5 mr-2 text-primary" />
            Profile Information
          </CardTitle>
          <CardDescription>
            Build your career digital twin with verified information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) => setFormData(prev => ({ ...prev, fullName: e.target.value }))}
                  placeholder="Enter your full name"
                  data-testid="input-full-name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="location">Location (MENA)</Label>
                <Select 
                  value={formData.location} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, location: value }))}
                >
                  <SelectTrigger data-testid="select-location">
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    {MENA_COUNTRIES.map((country) => (
                      <SelectItem key={country.value} value={country.value}>
                        {country.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="experience">Years of Experience</Label>
              <Input
                id="experience"
                type="number"
                min="0"
                max="50"
                value={formData.yearsExperience}
                onChange={(e) => setFormData(prev => ({ ...prev, yearsExperience: e.target.value }))}
                placeholder="e.g., 5"
                data-testid="input-experience"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="skills">Skills</Label>
              <div className="flex gap-2">
                <Input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="Type a skill and press Enter"
                  onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                  data-testid="input-new-skill"
                />
                <Button type="button" onClick={addSkill} data-testid="button-add-skill">
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.skills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="flex items-center gap-1">
                    {skill}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                      onClick={() => removeSkill(skill)}
                      data-testid={`button-remove-skill-${skill}`}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="portfolio">Portfolio/LinkedIn URL</Label>
              <Input
                id="portfolio"
                type="url"
                value={formData.portfolioUrl}
                onChange={(e) => setFormData(prev => ({ ...prev, portfolioUrl: e.target.value }))}
                placeholder="https://linkedin.com/in/yourprofile"
                data-testid="input-portfolio"
              />
            </div>
            
            <Button type="submit" disabled={isLoading} data-testid="button-save-profile">
              {isLoading ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile Completion</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progress</span>
              <span data-testid="text-profile-progress">{calculateProgress()}%</span>
            </div>
            <Progress value={calculateProgress()} className="w-full" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
