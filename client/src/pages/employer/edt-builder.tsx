import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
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
  Building2, Briefcase, Target, Settings, ChevronRight, CheckCircle,
  Globe, Users, Sparkles, ArrowRight, DollarSign, Clock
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

const COMPANY_SIZES = [
  { value: "startup_1_10", label: "Startup (1-10)" },
  { value: "small_11_50", label: "Small (11-50)" },
  { value: "medium_51_200", label: "Medium (51-200)" },
  { value: "large_201_1000", label: "Large (201-1000)" },
  { value: "enterprise_1000plus", label: "Enterprise (1000+)" }
];

export default function EDTBuilder() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("company");
  
  const [formData, setFormData] = useState({
    companyName: "",
    industry: "other",
    markets: [] as string[],
    companySize: "startup_1_10",
    companyStage: "growth",
    cultureProfile: {
      values: [] as string[],
      workStyle: "flexible" as "fast_paced" | "structured" | "flexible" | "collaborative",
      decisionMaking: "distributed" as "top_down" | "consensus" | "distributed" | "data_driven",
      communicationStyle: "mixed" as "formal" | "informal" | "mixed",
      innovationFocus: "pragmatic" as "cutting_edge" | "pragmatic" | "conservative",
      workLifeBalance: "balanced" as "demanding" | "balanced" | "flexible",
      hierarchyLevel: "flat" as "flat" | "moderate" | "traditional"
    },
    teamDynamics: {
      averageTeamSize: 10,
      crossFunctional: true,
      remoteDistribution: "hybrid" as "fully_remote" | "hybrid" | "office_first",
      internationalTeams: false
    }
  });

  const [roleReality, setRoleReality] = useState({
    roleTitle: "",
    department: "",
    reportsTo: "",
    teamContext: "",
    actualResponsibilities: [] as string[],
    performanceExpectations: {
      firstMonth: "",
      firstQuarter: "",
      firstYear: ""
    },
    compensationReality: {
      baseSalaryRange: { min: 0, max: 0, currency: "USD" },
      bonusStructure: "",
      equityAvailable: false
    },
    truthfulChallenges: [] as string[],
    workModeReality: "hybrid",
    travelExpectation: "occasional",
    requiredExperience: {
      minYears: 0,
      mustHaveSkills: [] as string[],
      niceToHaveSkills: [] as string[]
    }
  });

  const { data: edtData, isLoading } = useQuery<{ exists: boolean; profile?: any }>({
    queryKey: ["/api/v2/edt/profile"],
  });

  useEffect(() => {
    if (edtData?.profile) {
      setFormData(prev => ({
        ...prev,
        ...edtData.profile,
        cultureProfile: edtData.profile.cultureProfile || prev.cultureProfile,
        teamDynamics: edtData.profile.teamDynamics || prev.teamDynamics
      }));
    }
  }, [edtData]);

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch("/api/v2/edt/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error("Failed to save");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/v2/edt/profile"] });
      toast({ title: "Saved", description: "Your Employer Digital Twin has been updated." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const roleRealityMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch("/api/v2/edt/role-reality", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error("Failed to save");
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Saved", description: "Role reality has been saved." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const handleSaveCompany = () => {
    saveMutation.mutate(formData);
  };

  const handleSaveRole = () => {
    roleRealityMutation.mutate(roleReality);
  };

  const calculateCompleteness = () => {
    let score = 0;
    if (formData.companyName) score += 20;
    if (formData.industry !== "other") score += 15;
    if (formData.companySize) score += 15;
    if (formData.cultureProfile.workStyle) score += 15;
    if (roleReality.roleTitle) score += 20;
    if (roleReality.performanceExpectations.firstMonth) score += 15;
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
            <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-lg flex items-center justify-center">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-gray-900">Employer Digital Twin</h1>
              <p className="text-sm text-gray-500">Define your company and role reality</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-sm font-medium text-gray-700">{completeness}% Complete</div>
              <Progress value={completeness} className="w-32 h-2" />
            </div>
            <Button onClick={activeTab === "role" ? handleSaveRole : handleSaveCompany} disabled={saveMutation.isPending || roleRealityMutation.isPending}>
              {saveMutation.isPending || roleRealityMutation.isPending ? "Saving..." : "Save Progress"}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-3 gap-2 mb-6">
            <TabsTrigger value="company" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Company Profile
            </TabsTrigger>
            <TabsTrigger value="culture" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Culture & Work
            </TabsTrigger>
            <TabsTrigger value="role" className="flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              Role Reality
            </TabsTrigger>
          </TabsList>

          <TabsContent value="company">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Company Information</CardTitle>
                  <CardDescription>Tell us about your organization</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input
                      id="companyName"
                      placeholder="e.g., Acme Corp"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Industry</Label>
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
                      <Label>Company Size</Label>
                      <Select value={formData.companySize} onValueChange={(v) => setFormData({ ...formData, companySize: v })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select size" />
                        </SelectTrigger>
                        <SelectContent>
                          {COMPANY_SIZES.map(size => (
                            <SelectItem key={size.value} value={size.value}>{size.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Funding Stage</Label>
                    <Select value={formData.companyStage} onValueChange={(v) => setFormData({ ...formData, companyStage: v })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="early">Early Stage</SelectItem>
                        <SelectItem value="growth">Growth Stage</SelectItem>
                        <SelectItem value="mature">Mature</SelectItem>
                        <SelectItem value="established">Established</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="culture">
            <Card>
              <CardHeader>
                <CardTitle>Culture & Work Style</CardTitle>
                <CardDescription>How your team works together</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Work Style</Label>
                    <Select 
                      value={formData.cultureProfile.workStyle}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        cultureProfile: { ...formData.cultureProfile, workStyle: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fast_paced">Fast-paced</SelectItem>
                        <SelectItem value="structured">Structured</SelectItem>
                        <SelectItem value="flexible">Flexible</SelectItem>
                        <SelectItem value="collaborative">Collaborative</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Work-Life Balance</Label>
                    <Select 
                      value={formData.cultureProfile.workLifeBalance}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        cultureProfile: { ...formData.cultureProfile, workLifeBalance: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="demanding">Demanding</SelectItem>
                        <SelectItem value="balanced">Balanced</SelectItem>
                        <SelectItem value="flexible">Flexible</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Hierarchy Level</Label>
                    <Select 
                      value={formData.cultureProfile.hierarchyLevel}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        cultureProfile: { ...formData.cultureProfile, hierarchyLevel: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="flat">Flat / Minimal hierarchy</SelectItem>
                        <SelectItem value="moderate">Moderate structure</SelectItem>
                        <SelectItem value="traditional">Traditional hierarchy</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Decision Making</Label>
                    <Select 
                      value={formData.cultureProfile.decisionMaking}
                      onValueChange={(v) => setFormData({
                        ...formData,
                        cultureProfile: { ...formData.cultureProfile, decisionMaking: v as any }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="top_down">Top-down</SelectItem>
                        <SelectItem value="consensus">Consensus-based</SelectItem>
                        <SelectItem value="distributed">Distributed</SelectItem>
                        <SelectItem value="data_driven">Data-driven</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="role">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Role Reality</CardTitle>
                  <CardDescription>Be honest about what this role actually involves</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Role Title</Label>
                      <Input
                        placeholder="e.g., Senior BIM Engineer"
                        value={roleReality.roleTitle}
                        onChange={(e) => setRoleReality({ ...roleReality, roleTitle: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Department</Label>
                      <Input
                        placeholder="e.g., Engineering"
                        value={roleReality.department}
                        onChange={(e) => setRoleReality({ ...roleReality, department: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Reports To</Label>
                    <Input
                      placeholder="e.g., BIM Manager"
                      value={roleReality.reportsTo}
                      onChange={(e) => setRoleReality({ ...roleReality, reportsTo: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Team Context</Label>
                    <Textarea
                      placeholder="Describe the team this person will join..."
                      value={roleReality.teamContext}
                      onChange={(e) => setRoleReality({ ...roleReality, teamContext: e.target.value })}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-amber-500" />
                    Performance Expectations
                  </CardTitle>
                  <CardDescription>What does success look like?</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>First Month</Label>
                    <Textarea
                      placeholder="What should they accomplish in month 1?"
                      value={roleReality.performanceExpectations.firstMonth}
                      onChange={(e) => setRoleReality({
                        ...roleReality,
                        performanceExpectations: { ...roleReality.performanceExpectations, firstMonth: e.target.value }
                      })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>First Quarter</Label>
                    <Textarea
                      placeholder="What should they achieve in 90 days?"
                      value={roleReality.performanceExpectations.firstQuarter}
                      onChange={(e) => setRoleReality({
                        ...roleReality,
                        performanceExpectations: { ...roleReality.performanceExpectations, firstQuarter: e.target.value }
                      })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>First Year</Label>
                    <Textarea
                      placeholder="What does a successful year look like?"
                      value={roleReality.performanceExpectations.firstYear}
                      onChange={(e) => setRoleReality({
                        ...roleReality,
                        performanceExpectations: { ...roleReality.performanceExpectations, firstYear: e.target.value }
                      })}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-500" />
                    Compensation Reality
                  </CardTitle>
                  <CardDescription>Be transparent about what you offer</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Base Salary Range (USD)</Label>
                    <div className="grid grid-cols-2 gap-4">
                      <Input
                        type="number"
                        placeholder="Minimum"
                        value={roleReality.compensationReality.baseSalaryRange.min || ""}
                        onChange={(e) => setRoleReality({
                          ...roleReality,
                          compensationReality: {
                            ...roleReality.compensationReality,
                            baseSalaryRange: { ...roleReality.compensationReality.baseSalaryRange, min: parseInt(e.target.value) || 0 }
                          }
                        })}
                      />
                      <Input
                        type="number"
                        placeholder="Maximum"
                        value={roleReality.compensationReality.baseSalaryRange.max || ""}
                        onChange={(e) => setRoleReality({
                          ...roleReality,
                          compensationReality: {
                            ...roleReality.compensationReality,
                            baseSalaryRange: { ...roleReality.compensationReality.baseSalaryRange, max: parseInt(e.target.value) || 0 }
                          }
                        })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Bonus Structure</Label>
                    <Input
                      placeholder="e.g., 10-15% annual bonus based on performance"
                      value={roleReality.compensationReality.bonusStructure}
                      onChange={(e) => setRoleReality({
                        ...roleReality,
                        compensationReality: { ...roleReality.compensationReality, bonusStructure: e.target.value }
                      })}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-200">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-indigo-100 rounded-lg">
                      <Sparkles className="h-6 w-6 text-indigo-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">Ready to find matches?</h3>
                      <p className="text-sm text-gray-600 mb-4">
                        Once you've defined your role reality, we can match you with pre-verified candidates.
                      </p>
                      <Link href="/employer/ai-matches">
                        <Button className="bg-indigo-600 hover:bg-indigo-700">
                          Find AI Matches
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-8 flex justify-between">
          <Button variant="outline" onClick={() => {
            const tabs = ["company", "culture", "role"];
            const currentIndex = tabs.indexOf(activeTab);
            if (currentIndex > 0) setActiveTab(tabs[currentIndex - 1]);
          }}>
            Previous
          </Button>
          <Button onClick={() => {
            const tabs = ["company", "culture", "role"];
            const currentIndex = tabs.indexOf(activeTab);
            if (currentIndex < tabs.length - 1) {
              setActiveTab(tabs[currentIndex + 1]);
            } else {
              handleSaveRole();
            }
          }}>
            {activeTab === "role" ? "Save & Continue" : "Next"}
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
