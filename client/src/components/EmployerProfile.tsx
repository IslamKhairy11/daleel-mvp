import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface EmployerProfileProps {
  user: any;
  profile: any;
  onProfileUpdate: (profile: any) => void;
}

export default function EmployerProfile({ user, profile, onProfileUpdate }: EmployerProfileProps) {
  const [formData, setFormData] = useState({
    companyName: "",
    industry: "",
    companySize: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadEmployerData();
  }, [profile]);

  const loadEmployerData = async () => {
    if (!profile?.id) return;
    
    try {
      const response = await fetch(`/api/employer/profile/${profile.id}`);
      const employerData = await response.json();
      
      setFormData({
        companyName: employerData.companyName || "",
        industry: employerData.industry || "",
        companySize: employerData.companySize || "",
      });
    } catch (error) {
      console.error("Failed to load employer data:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const employerData = {
        profileId: profile.id,
        ...formData,
      };

      const existingEmployer = await fetch(`/api/employer/profile/${profile.id}`);
      const employerExists = await existingEmployer.json();

      if (employerExists && Object.keys(employerExists).length > 0) {
        await apiRequest("PUT", `/api/employer/profile/${profile.id}`, employerData);
      } else {
        await apiRequest("POST", "/api/employer", employerData);
      }

      toast({
        title: "Success",
        description: "Company information saved successfully!",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save company information",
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
          <Building className="h-5 w-5 mr-2 text-primary" />
          Company Information
        </CardTitle>
        <CardDescription>
          Provide details about your company to attract the right talent
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">Company Name</Label>
              <Input
                id="companyName"
                value={formData.companyName}
                onChange={(e) => setFormData(prev => ({ ...prev, companyName: e.target.value }))}
                placeholder="Enter company name"
                data-testid="input-company-name"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>
              <Select 
                value={formData.industry} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, industry: value }))}
              >
                <SelectTrigger data-testid="select-industry">
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="architecture">Architecture</SelectItem>
                  <SelectItem value="engineering">Engineering</SelectItem>
                  <SelectItem value="construction">Construction</SelectItem>
                  <SelectItem value="infrastructure">Infrastructure</SelectItem>
                  <SelectItem value="urban-planning">Urban Planning</SelectItem>
                  <SelectItem value="real-estate">Real Estate Development</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="companySize">Company Size</Label>
            <Select 
              value={formData.companySize} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, companySize: value }))}
            >
              <SelectTrigger data-testid="select-company-size">
                <SelectValue placeholder="Select company size" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1-10">1-10 employees</SelectItem>
                <SelectItem value="11-50">11-50 employees</SelectItem>
                <SelectItem value="51-200">51-200 employees</SelectItem>
                <SelectItem value="201-500">201-500 employees</SelectItem>
                <SelectItem value="500+">500+ employees</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Button type="submit" disabled={isLoading} data-testid="button-save-company">
            {isLoading ? "Saving..." : "Save Company Information"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
