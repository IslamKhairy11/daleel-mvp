import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  User, Briefcase, Target, Settings, ChevronRight, CheckCircle,
  Globe, MapPin, Sparkles, ArrowRight
} from "lucide-react";
import { Link } from "wouter";

const INDUSTRIES = [
  { value: "aec", label: "Architecture, Engineering & Construction" },
  { value: "technology", label: "Technology" },
  { value: "finance", label: "Finance" },
  { value: "healthcare", label: "Healthcare" },
  { value: "operations", label: "Operations" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "retail", label: "Retail" },
  { value: "energy", label: "Energy" },
  { value: "consulting", label: "Consulting" },
  { value: "legal", label: "Legal" },
  { value: "education", label: "Education" },
  { value: "other", label: "Other" }
];

const MARKETS = [
  { value: "egypt", label: "Egypt" },
  { value: "gcc", label: "GCC" },
  { value: "mena", label: "MENA" },
  { value: "europe", label: "Europe" },
  { value: "north_america", label: "North America" },
  { value: "asia_pacific", label: "Asia Pacific" },
  { value: "global", label: "Global" }
];

const SENIORITY_LEVELS = [
  { value: "entry", label: "Entry Level" },
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid-Level" },
  { value: "senior", label: "Senior" },
  { value: "lead", label: "Lead" },
  { value: "principal", label: "Principal" },
  { value: "executive", label: "Executive" }
];

export default function CDTBuilder() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("role");
  
  const [formData, setFormData] = useState({
    currentRole: "",
    targetRole: "",
    industry: "other",
    market: "global",
    seniorityLevel: "mid",
    totalExperienceYears: 0,
    industryExperienceYears: 0,
    currentCompany: "",
    workStyleProfile: {
      autonomyPreference: 0.5,
      collaborationStyle: "hybrid",
      communicationStyle: "direct",
      decisionMakingStyle: "data_driven",
      workPace: "flexible",
      feedbackPreference: "frequent"
    },
    constraints: {
      locationPreferences: [],
      workModePreference: "flexible",
      salaryExpectation: { min: 0, max: 0, currency: "USD" },
      noticePeriod: "",
      travelWillingness: "occasional",
      relocationOpen: false,
      visaRequired: false,
      startDate: ""
    },
    intent: {
      activelyLooking: true,
      openToOpportunities: true,
      motivations: [],
      dealbreakers: [],
      idealCompanySize: "any",
      idealCulture: []
    }
  });

  const { data: cdtData, isLoading } = useQuery<{ exists: boolean; profile?: any; signals?: any[] }>({
    queryKey: ["/api/v2/cdt/profile"],
  });

  useEffect(() => {
    if (cdtData?.profile) {
      setFormData(prev => ({
        ...prev,
        ...cdtData.profile,
        workStyleProfile: cdtData.profile.workStyleProfile || prev.workStyleProfile,
        constraints: cdtData.profile.constraints || prev.constraints,
        intent: cdtData.profile.intent || prev.intent
      }));
    }
  }, [cdtData]);

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch("/api/v2/cdt/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error("Failed to save");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/v2/cdt/profile"] });
      toast({ title: "Saved", description: "Your Career Digital Twin has been updated." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const handleSave = () => {
    saveMutation.mutate(formData);
  };

  const calculateCompleteness = () => {
    let score = 0;
    if (formData.currentRole) score += 15;
    if (formData.industry !== "other") score += 15;
    if (formData.seniorityLevel) score += 10;
    if (formData.totalExperienceYears > 0) score += 10;
    if (formData.workStyleProfile.collaborationStyle) score += 15;
    if (formData.constraints.workModePreference) score += 10;
    if (formData.intent.activelyLooking !== undefined) score += 10;
    if (formData.targetRole) score += 15;
    return score;
  };

  const completeness = calculateCompleteness();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-teal-500 to-teal-600 rounded-lg flex items-center justify-center">
              <User className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-gray-900">Career Digital Twin</h1>
              <p className="text-sm text-gray-500">Build your professional identity</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-sm font-medium text-gray-700">{completeness}% Complete</div>
              <Progress value={completeness} className="w-32 h-2" />
            </div>
            <Button onClick={handleSave} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Saving..." : "Save Progress"}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-4 gap-2 mb-6">
            <TabsTrigger value="role" className="flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              Role & Industry
            </TabsTrigger>
            <TabsTrigger value="workstyle" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Work Style
            </TabsTrigger>
            <TabsTrigger value="constraints" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Preferences
            </TabsTrigger>
            <TabsTrigger value="intent" className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Career Intent
            </TabsTrigger>
          </TabsList>

          <TabsContent value="role">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Your Role</CardTitle>
                  <CardDescription>Tell us about your current and target role</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="currentRole">Current Role</Label>
                      <Input
                        id="currentRole"
                        placeholder="e.g., Senior BIM Engineer"
                        value={formData.currentRole}
                        onChange={(e) => setFormData({ ...formData, currentRole: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="targetRole">Target Role</Label>
                      <Input
                        id="targetRole"
                        placeholder="e.g., BIM Manager"
                        value={formData.targetRole}
                        onChange={(e) => setFormData({ ...formData, targetRole: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="industry">Primary Industry</Label>
                      <Select value={formData.industry} onValueChange={(v) => setFormData({ ...formData, industry: v })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select industry" />
                        </SelectTrigger>
                        <SelectContent>
                          {INDUSTRIES.map(ind => (
                            <SelectItem key={ind.value} value={ind.value}>{ind.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="market">Primary Market</Label>
                      <Select value={formData.market} onValueChange={(v) => setFormData({ ...formData, market: v })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select market" />
                        </SelectTrigger>
                        <SelectContent>
                          {MARKETS.map(m => (
                            <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="seniority">Seniority Level</Label>
                      <Select value={formData.seniorityLevel} onValueChange={(v) => setFormData({ ...formData, seniorityLevel: v })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select level" />
                        </SelectTrigger>
                        <SelectContent>
                          {SENIORITY_LEVELS.map(level => (
                            <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="totalExp">Total Experience (years)</Label>
                      <Input
                        id="totalExp"
                        type="number"
                        min="0"
                        value={formData.totalExperienceYears}
                        onChange={(e) => setFormData({ ...formData, totalExperienceYears: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="industryExp">Industry Experience (years)</Label>
                      <Input
                        id="industryExp"
                        type="number"
                        min="0"
                        value={formData.industryExperienceYears}
                        onChange={(e) => setFormData({ ...formData, industryExperienceYears: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="company">Current Company</Label>
                    <Input
                      id="company"
                      placeholder="e.g., AECOM"
                      value={formData.currentCompany}
                      onChange={(e) => setFormData({ ...formData, currentCompany: e.target.value })}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-teal-50 to-cyan-50 border-teal-200">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-teal-100 rounded-lg">
                      <Sparkles className="h-6 w-6 text-teal-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">Ready to verify your skills?</h3>
                      <p className="text-sm text-gray-600 mb-4">
                        Based on your role and industry, we'll generate personalized skill verification scenarios.
                      </p>
                      <Link href="/talent/skill-verification">
                        <Button className="bg-teal-600 hover:bg-teal-700">
                          Start Skill Verification
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="workstyle">
            <Card>
              <CardHeader>
                <CardTitle>Work Style Profile</CardTitle>
                <CardDescription>How you prefer to work</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Collaboration Style</Label>
                    <Select 
                      value={formData.workStyleProfile.collaborationStyle}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        workStyleProfile: { ...formData.workStyleProfile, collaborationStyle: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="independent">Independent Worker</SelectItem>
                        <SelectItem value="team_oriented">Team Oriented</SelectItem>
                        <SelectItem value="hybrid">Hybrid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Communication Style</Label>
                    <Select 
                      value={formData.workStyleProfile.communicationStyle}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        workStyleProfile: { ...formData.workStyleProfile, communicationStyle: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="direct">Direct</SelectItem>
                        <SelectItem value="diplomatic">Diplomatic</SelectItem>
                        <SelectItem value="analytical">Analytical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Decision Making Style</Label>
                    <Select 
                      value={formData.workStyleProfile.decisionMakingStyle}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        workStyleProfile: { ...formData.workStyleProfile, decisionMakingStyle: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="data_driven">Data Driven</SelectItem>
                        <SelectItem value="intuitive">Intuitive</SelectItem>
                        <SelectItem value="consensus">Consensus-Based</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Work Pace</Label>
                    <Select 
                      value={formData.workStyleProfile.workPace}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        workStyleProfile: { ...formData.workStyleProfile, workPace: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fast">Fast-Paced</SelectItem>
                        <SelectItem value="measured">Measured</SelectItem>
                        <SelectItem value="flexible">Flexible</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="constraints">
            <Card>
              <CardHeader>
                <CardTitle>Work Preferences</CardTitle>
                <CardDescription>Your constraints and requirements</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Work Mode Preference</Label>
                    <Select 
                      value={formData.constraints.workModePreference}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        constraints: { ...formData.constraints, workModePreference: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="remote">Remote</SelectItem>
                        <SelectItem value="hybrid">Hybrid</SelectItem>
                        <SelectItem value="onsite">On-site</SelectItem>
                        <SelectItem value="flexible">Flexible</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Travel Willingness</Label>
                    <Select 
                      value={formData.constraints.travelWillingness}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        constraints: { ...formData.constraints, travelWillingness: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Travel</SelectItem>
                        <SelectItem value="occasional">Occasional</SelectItem>
                        <SelectItem value="frequent">Frequent</SelectItem>
                        <SelectItem value="extensive">Extensive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Salary Expectation (USD)</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      type="number"
                      placeholder="Minimum"
                      value={formData.constraints.salaryExpectation.min || ""}
                      onChange={(e) => setFormData({
                        ...formData,
                        constraints: {
                          ...formData.constraints,
                          salaryExpectation: { ...formData.constraints.salaryExpectation, min: parseInt(e.target.value) || 0 }
                        }
                      })}
                    />
                    <Input
                      type="number"
                      placeholder="Maximum"
                      value={formData.constraints.salaryExpectation.max || ""}
                      onChange={(e) => setFormData({
                        ...formData,
                        constraints: {
                          ...formData.constraints,
                          salaryExpectation: { ...formData.constraints.salaryExpectation, max: parseInt(e.target.value) || 0 }
                        }
                      })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="intent">
            <Card>
              <CardHeader>
                <CardTitle>Career Intent</CardTitle>
                <CardDescription>What you're looking for</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Job Search Status</Label>
                    <Select 
                      value={formData.intent.activelyLooking ? "active" : "passive"}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        intent: { ...formData.intent, activelyLooking: v === "active", openToOpportunities: true }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Actively Looking</SelectItem>
                        <SelectItem value="passive">Open to Opportunities</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Ideal Company Size</Label>
                    <Select 
                      value={formData.intent.idealCompanySize}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        intent: { ...formData.intent, idealCompanySize: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="startup">Startup</SelectItem>
                        <SelectItem value="scaleup">Scale-up</SelectItem>
                        <SelectItem value="enterprise">Enterprise</SelectItem>
                        <SelectItem value="any">Any Size</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="mt-8 flex justify-between">
          <Button variant="outline" onClick={() => {
            const tabs = ["role", "workstyle", "constraints", "intent"];
            const currentIndex = tabs.indexOf(activeTab);
            if (currentIndex > 0) setActiveTab(tabs[currentIndex - 1]);
          }}>
            Previous
          </Button>
          <Button onClick={() => {
            const tabs = ["role", "workstyle", "constraints", "intent"];
            const currentIndex = tabs.indexOf(activeTab);
            if (currentIndex < tabs.length - 1) {
              setActiveTab(tabs[currentIndex + 1]);
            } else {
              handleSave();
            }
          }}>
            {activeTab === "intent" ? "Save & Continue" : "Next"}
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
