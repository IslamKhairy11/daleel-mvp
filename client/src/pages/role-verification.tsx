import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { 
  CheckCircle, AlertTriangle, Clock, Target, Briefcase, 
  MapPin, ChevronRight, ArrowLeft, FileText, Award, BarChart3,
  Shield, TrendingUp, Users, Globe
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

type Step = "role_selection" | "skill_verification" | "cultural_assessment" | "summary";

interface Role {
  id: string;
  roleName: string;
  industry: string;
  seniority: string;
  market: string;
  description: string;
}

interface RoleSkill {
  id: string;
  skillId: string;
  relevanceWeight: number;
  isRequired: boolean;
  minimumConfidence: number;
  skill: {
    id: string;
    skillName: string;
    category: string;
    description: string;
  };
}

interface Scenario {
  id: string;
  scenarioText: string;
  scenarioContext?: string;
  options: { id: string; text: string; score: number; explanation?: string; tradeoffs?: string[] }[];
  timeLimitSeconds: number;
}

interface CulturalTrait {
  id: string;
  traitName: string;
  description: string;
  category: string;
  assessmentMethod: string;
}

interface SkillConfidenceResult {
  skillId: string;
  skillName: string;
  confidenceScore: number;
  evidenceCoverage: number;
  riskFlags: string[];
  signalBreakdown: any;
  roleBenchmark?: {
    meetsMinimum: boolean;
    meetsTarget: boolean;
    relevanceWeight: number;
    isRequired: boolean;
  };
}

export default function RoleVerification() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const [step, setStep] = useState<Step>("role_selection");
  const [selectedMarket, setSelectedMarket] = useState<string>("");
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [currentSkillIndex, setCurrentSkillIndex] = useState(0);
  const [skillResults, setSkillResults] = useState<SkillConfidenceResult[]>([]);
  const [currentSignals, setCurrentSignals] = useState<any>({});
  const [culturalResponses, setCulturalResponses] = useState<any[]>([]);
  const [verificationResult, setVerificationResult] = useState<any>(null);

  const { data: roles = [] } = useQuery<Role[]>({
    queryKey: ["/api/role-verification/roles", { market: selectedMarket }],
    queryFn: async () => {
      const params = selectedMarket ? `?market=${selectedMarket}` : '';
      const res = await fetch(`/api/role-verification/roles${params}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch roles");
      return res.json();
    },
    enabled: true,
  });

  const { data: roleSkills = [] } = useQuery<RoleSkill[]>({
    queryKey: ["/api/role-verification/roles", selectedRoleId, "skills"],
    queryFn: async () => {
      const res = await fetch(`/api/role-verification/roles/${selectedRoleId}/skills`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch role skills");
      return res.json();
    },
    enabled: !!selectedRoleId,
  });

  const { data: culturalTraits = [] } = useQuery<CulturalTrait[]>({
    queryKey: ["/api/role-verification/cultural-traits"],
    enabled: step === "cultural_assessment",
  });

  const currentSkill = roleSkills[currentSkillIndex];
  
  const { data: scenarios = [] } = useQuery<Scenario[]>({
    queryKey: ["/api/role-verification/skills", currentSkill?.skillId, "scenarios", { roleId: selectedRoleId, market: selectedMarket }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedRoleId) params.set("roleId", selectedRoleId);
      if (selectedMarket) params.set("market", selectedMarket);
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`/api/role-verification/skills/${currentSkill?.skillId}/scenarios${query}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch scenarios");
      return res.json();
    },
    enabled: !!currentSkill?.skillId && step === "skill_verification",
  });

  const selectedRole = roles.find(r => r.id === selectedRoleId);

  const verifySkillMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/role-verification/verify-skill", data);
      return response.json();
    },
    onSuccess: (result) => {
      setSkillResults(prev => [...prev, result]);
      if (currentSkillIndex < roleSkills.length - 1) {
        setCurrentSkillIndex(prev => prev + 1);
        setCurrentSignals({});
      } else {
        setStep("cultural_assessment");
      }
    },
  });

  const verifyRoleMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/role-verification/verify-role", data);
      return response.json();
    },
    onSuccess: (result) => {
      setVerificationResult(result);
      setStep("summary");
    },
  });

  const handleRoleSelect = () => {
    if (selectedRoleId) {
      setStep("skill_verification");
    }
  };

  const handleScenarioAnswer = (optionId: string, responseTimeMs: number) => {
    setCurrentSignals((prev: any) => ({
      ...prev,
      scenario: {
        scenarioId: scenarios[0]?.id,
        selectedOptionId: optionId,
        responseTimeMs,
      },
    }));
  };

  const handleEvidenceSubmit = (data: any) => {
    setCurrentSignals((prev: any) => ({
      ...prev,
      evidence: {
        hasEvidence: true,
        ...data,
      },
    }));
  };

  const handleSelfReportSubmit = (data: any) => {
    setCurrentSignals((prev: any) => ({
      ...prev,
      selfReport: data,
    }));
  };

  const handleMarketCalibration = (data: any) => {
    setCurrentSignals((prev: any) => ({
      ...prev,
      marketCalibration: data,
    }));
  };

  const submitSkillVerification = () => {
    verifySkillMutation.mutate({
      skillId: currentSkill.skillId,
      roleId: selectedRoleId,
      signals: currentSignals,
    });
  };

  const handleCulturalResponse = (traitId: string, response: number | string, assessmentMethod: string) => {
    setCulturalResponses(prev => {
      const existing = prev.findIndex(r => r.traitId === traitId);
      const newResponse = { traitId, response, assessmentMethod, score: response };
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = newResponse;
        return updated;
      }
      return [...prev, newResponse];
    });
  };

  const submitFinalVerification = () => {
    verifyRoleMutation.mutate({
      roleId: selectedRoleId,
      market: selectedMarket || selectedRole?.market,
      skillVerifications: skillResults.map(sr => ({
        skillId: sr.skillId,
        signals: sr.signalBreakdown,
      })),
      culturalAssessment: { responses: culturalResponses },
    });
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 0.75) return "text-green-600";
    if (score >= 0.5) return "text-amber-600";
    return "text-red-600";
  };

  const getConfidenceBadge = (score: number) => {
    if (score >= 0.75) return <Badge className="bg-green-100 text-green-800">High Confidence</Badge>;
    if (score >= 0.5) return <Badge className="bg-amber-100 text-amber-800">Medium Confidence</Badge>;
    return <Badge className="bg-red-100 text-red-800">Low Confidence</Badge>;
  };

  const markets = [
    { value: "mena", label: "MENA Region" },
    { value: "gcc", label: "GCC Countries" },
    { value: "europe", label: "Europe" },
    { value: "north_america", label: "North America" },
    { value: "asia_pacific", label: "Asia Pacific" },
    { value: "global", label: "Global" },
  ];

  return (
    <div className="min-h-screen bg-enterprise-gradient">
      {/* Professional Navigation */}
      <nav className="bg-white/80 backdrop-blur-sm border-b border-gray-200 px-4 py-4 sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between">
          <Link href="/">
            <span className="text-xl font-bold bg-gradient-to-r from-teal-600 to-teal-500 bg-clip-text text-transparent cursor-pointer">daleel.ai</span>
          </Link>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-sm text-gray-500">
              <Shield className="h-4 w-4 text-teal-500" />
              <span>Verified Skills Assessment</span>
            </div>
            <Link href="/talent-dashboard">
              <Button variant="outline" size="sm" className="hover:border-teal-300">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </nav>
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Progress indicator */}
        <div className="mb-8 bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Career Verification</h1>
              <p className="text-sm text-gray-500 mt-1">Build your verified professional profile</p>
            </div>
            <div className="flex items-center gap-2 bg-teal-50 px-3 py-1.5 rounded-full">
              <div className="w-6 h-6 rounded-full bg-teal-600 text-white flex items-center justify-center text-xs font-medium">
                {step === "role_selection" ? 1 : step === "skill_verification" ? 2 : step === "cultural_assessment" ? 3 : 4}
              </div>
              <span className="text-sm font-medium text-teal-700">of 4</span>
            </div>
          </div>
          <Progress 
            value={
              step === "role_selection" ? 25 : 
              step === "skill_verification" ? 25 + (50 * (currentSkillIndex + 1) / Math.max(roleSkills.length, 1)) : 
              step === "cultural_assessment" ? 85 : 
              100
            } 
            className="h-2.5 bg-teal-100"
          />
          <div className="flex justify-between text-xs mt-3">
            <span className={`flex items-center gap-1 ${step === "role_selection" ? "text-teal-600 font-medium" : "text-gray-400"}`}>
              <span className={`w-2 h-2 rounded-full ${step === "role_selection" ? "bg-teal-600" : "bg-gray-300"}`} />
              Role Selection
            </span>
            <span className={`flex items-center gap-1 ${step === "skill_verification" ? "text-teal-600 font-medium" : "text-gray-400"}`}>
              <span className={`w-2 h-2 rounded-full ${step === "skill_verification" ? "bg-teal-600" : "bg-gray-300"}`} />
              Skills Verification
            </span>
            <span className={`flex items-center gap-1 ${step === "cultural_assessment" ? "text-teal-600 font-medium" : "text-gray-400"}`}>
              <span className={`w-2 h-2 rounded-full ${step === "cultural_assessment" ? "bg-teal-600" : "bg-gray-300"}`} />
              Cultural Fit
            </span>
            <span className={`flex items-center gap-1 ${step === "summary" ? "text-teal-600 font-medium" : "text-gray-400"}`}>
              <span className={`w-2 h-2 rounded-full ${step === "summary" ? "bg-teal-600" : "bg-gray-300"}`} />
              Summary
            </span>
          </div>
        </div>

        {/* Step 1: Role Selection */}
        {step === "role_selection" && (
          <Card className="shadow-lg border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-teal-600" />
                Select Your Target Role
              </CardTitle>
              <CardDescription>
                Choose the role, market, and seniority level you want to verify your skills against
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Market Region</Label>
                  <Select value={selectedMarket} onValueChange={setSelectedMarket}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select market region" />
                    </SelectTrigger>
                    <SelectContent>
                      {markets.map(m => (
                        <SelectItem key={m.value} value={m.value}>
                          <div className="flex items-center gap-2">
                            <Globe className="h-4 w-4" />
                            {m.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Target Role</Label>
                <div className="grid gap-3">
                  {roles
                    .filter(r => !selectedMarket || r.market === selectedMarket || r.market === 'global')
                    .map(role => (
                    <div
                      key={role.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all ${
                        selectedRoleId === role.id 
                          ? "border-teal-500 bg-teal-50" 
                          : "border-gray-200 hover:border-teal-300"
                      }`}
                      onClick={() => setSelectedRoleId(role.id)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-medium text-gray-900">{role.roleName}</h3>
                          <p className="text-sm text-gray-500">{role.description}</p>
                        </div>
                        <div className="flex gap-2">
                          <Badge variant="outline" className="capitalize">{role.seniority}</Badge>
                          <Badge variant="secondary" className="capitalize">{role.market}</Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedRole && (
                <div className="p-4 bg-teal-50 rounded-lg border border-teal-200">
                  <h4 className="font-medium text-teal-800 mb-2">Selected Role Overview</h4>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-teal-600">Industry:</span>
                      <span className="ml-2 font-medium">{selectedRole.industry}</span>
                    </div>
                    <div>
                      <span className="text-teal-600">Seniority:</span>
                      <span className="ml-2 font-medium capitalize">{selectedRole.seniority}</span>
                    </div>
                    <div>
                      <span className="text-teal-600">Market:</span>
                      <span className="ml-2 font-medium capitalize">{selectedRole.market}</span>
                    </div>
                  </div>
                </div>
              )}

              <Button 
                onClick={handleRoleSelect} 
                disabled={!selectedRoleId}
                className="w-full bg-teal-600 hover:bg-teal-700"
              >
                Continue to Skills Verification
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Skill Verification */}
        {step === "skill_verification" && currentSkill && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 mb-4">
              <Button variant="ghost" size="sm" onClick={() => setStep("role_selection")}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="text-sm text-gray-500">
                Skill {currentSkillIndex + 1} of {roleSkills.length}
              </div>
            </div>

            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Award className="h-5 w-5 text-teal-600" />
                      {currentSkill.skill.skillName}
                    </CardTitle>
                    <CardDescription>{currentSkill.skill.description}</CardDescription>
                  </div>
                  {currentSkill.isRequired && (
                    <Badge className="bg-red-100 text-red-800">Required</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-8">
                {/* Scenario Assessment */}
                {scenarios.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-medium flex items-center gap-2">
                      <Clock className="h-4 w-4 text-amber-600" />
                      Scenario Assessment
                    </h3>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-gray-700 mb-4">{scenarios[0].scenarioText}</p>
                      {scenarios[0].scenarioContext && (
                        <p className="text-sm text-gray-500 italic mb-4">{scenarios[0].scenarioContext}</p>
                      )}
                      <RadioGroup
                        value={currentSignals.scenario?.selectedOptionId}
                        onValueChange={(value) => handleScenarioAnswer(value, Date.now())}
                      >
                        {scenarios[0].options.map((option) => (
                          <div key={option.id} className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-white">
                            <RadioGroupItem value={option.id} id={option.id} />
                            <Label htmlFor={option.id} className="cursor-pointer">
                              {option.text}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>
                  </div>
                )}

                {/* Evidence Submission */}
                <div className="space-y-4">
                  <h3 className="font-medium flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-600" />
                    Evidence Submission
                  </h3>
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                    <div>
                      <Label>Portfolio Link or Work Sample URL</Label>
                      <Input 
                        placeholder="https://..."
                        onChange={(e) => handleEvidenceSubmit({ url: e.target.value, description: currentSignals.evidence?.description })}
                      />
                    </div>
                    <div>
                      <Label>Describe your evidence</Label>
                      <Textarea 
                        placeholder="Describe the work sample, project, or certification that demonstrates this skill..."
                        onChange={(e) => handleEvidenceSubmit({ description: e.target.value, url: currentSignals.evidence?.url })}
                      />
                    </div>
                  </div>
                </div>

                {/* Self-Report Experience */}
                <div className="space-y-4">
                  <h3 className="font-medium flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-purple-600" />
                    Experience Profile
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                    <div>
                      <Label>Years of Experience</Label>
                      <Select onValueChange={(v) => handleSelfReportSubmit({ 
                        ...currentSignals.selfReport, 
                        yearsExperience: v 
                      })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0-1">0-1 years</SelectItem>
                          <SelectItem value="1-3">1-3 years</SelectItem>
                          <SelectItem value="3-5">3-5 years</SelectItem>
                          <SelectItem value="5-10">5-10 years</SelectItem>
                          <SelectItem value="10+">10+ years</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Project Count</Label>
                      <Input 
                        type="number" 
                        placeholder="Number of projects"
                        onChange={(e) => handleSelfReportSubmit({
                          ...currentSignals.selfReport,
                          projectCount: parseInt(e.target.value) || 0
                        })}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label>Tools Used (comma-separated)</Label>
                      <Input 
                        placeholder="e.g., Revit, AutoCAD, Navisworks"
                        onChange={(e) => handleSelfReportSubmit({
                          ...currentSignals.selfReport,
                          toolsUsed: e.target.value.split(',').map(t => t.trim()).filter(Boolean)
                        })}
                      />
                    </div>
                  </div>
                </div>

                {/* Market Calibration */}
                {selectedRole?.market && selectedRole.market !== 'global' && (
                  <div className="space-y-4">
                    <h3 className="font-medium flex items-center gap-2">
                      <Globe className="h-4 w-4 text-green-600" />
                      Market Calibration ({selectedRole.market.toUpperCase()})
                    </h3>
                    <div className="p-4 bg-gray-50 rounded-lg space-y-4">
                      <div>
                        <Label>Regional Standards Knowledge</Label>
                        <Textarea 
                          placeholder="Describe your knowledge of local building codes, regulations, and standards..."
                          onChange={(e) => handleMarketCalibration({
                            ...currentSignals.marketCalibration,
                            constraintAwareness: e.target.value
                          })}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <Button 
                  onClick={submitSkillVerification}
                  disabled={verifySkillMutation.isPending}
                  className="w-full bg-teal-600 hover:bg-teal-700"
                >
                  {verifySkillMutation.isPending ? "Verifying..." : 
                   currentSkillIndex < roleSkills.length - 1 ? "Submit & Continue to Next Skill" : "Submit & Continue to Cultural Assessment"}
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>

            {/* Progress summary */}
            {skillResults.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Completed Skills</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {skillResults.map(result => (
                      <div key={result.skillId} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                        <span>{result.skillName}</span>
                        <div className="flex items-center gap-2">
                          <span className={`font-medium ${getConfidenceColor(result.confidenceScore)}`}>
                            {Math.round(result.confidenceScore * 100)}%
                          </span>
                          {result.roleBenchmark?.meetsMinimum ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-amber-600" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Step 3: Cultural Assessment */}
        {step === "cultural_assessment" && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 mb-4">
              <Button variant="ghost" size="sm" onClick={() => setStep("skill_verification")}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-teal-600" />
                  Cultural Fit Assessment
                </CardTitle>
                <CardDescription>
                  Help us understand your work style and preferences to find the best role match
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {culturalTraits.slice(0, 6).map(trait => (
                  <div key={trait.id} className="p-4 bg-gray-50 rounded-lg space-y-3">
                    <div>
                      <h4 className="font-medium">{trait.traitName}</h4>
                      <p className="text-sm text-gray-500">{trait.description}</p>
                    </div>
                    
                    {trait.assessmentMethod === 'likert' && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>Strongly Disagree</span>
                          <span>Strongly Agree</span>
                        </div>
                        <Slider
                          defaultValue={[3]}
                          min={1}
                          max={5}
                          step={1}
                          onValueChange={(value) => handleCulturalResponse(trait.id, value[0] / 5, trait.assessmentMethod)}
                          className="py-2"
                        />
                      </div>
                    )}

                    {trait.assessmentMethod === 'preference' && (
                      <Textarea 
                        placeholder="Describe your preference..."
                        onChange={(e) => handleCulturalResponse(trait.id, e.target.value, trait.assessmentMethod)}
                      />
                    )}

                    {trait.assessmentMethod === 'scenario' && (
                      <RadioGroup onValueChange={(v) => handleCulturalResponse(trait.id, parseFloat(v), trait.assessmentMethod)}>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="0.25" id={`${trait.id}-1`} />
                          <Label htmlFor={`${trait.id}-1`}>Rarely</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="0.5" id={`${trait.id}-2`} />
                          <Label htmlFor={`${trait.id}-2`}>Sometimes</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="0.75" id={`${trait.id}-3`} />
                          <Label htmlFor={`${trait.id}-3`}>Often</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="1" id={`${trait.id}-4`} />
                          <Label htmlFor={`${trait.id}-4`}>Always</Label>
                        </div>
                      </RadioGroup>
                    )}
                  </div>
                ))}

                <Button 
                  onClick={submitFinalVerification}
                  disabled={verifyRoleMutation.isPending}
                  className="w-full bg-teal-600 hover:bg-teal-700"
                >
                  {verifyRoleMutation.isPending ? "Completing Verification..." : "Complete Verification"}
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 4: Summary */}
        {step === "summary" && verificationResult && (
          <div className="space-y-6">
            <Card>
              <CardHeader className="bg-gradient-to-r from-teal-500 to-teal-600 text-white rounded-t-lg">
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-6 w-6" />
                  Verification Complete
                </CardTitle>
                <CardDescription className="text-teal-100">
                  {verificationResult.roleName} - {verificationResult.market.toUpperCase()} Market
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                {/* Overall Score */}
                <div className="text-center mb-8">
                  <div className={`text-5xl font-bold ${getConfidenceColor(verificationResult.overallConfidence)}`}>
                    {Math.round(verificationResult.overallConfidence * 100)}%
                  </div>
                  <p className="text-gray-500 mt-2">Overall Role Confidence</p>
                  {getConfidenceBadge(verificationResult.overallConfidence)}
                </div>

                {/* Skill Results Grid */}
                <div className="mb-8">
                  <h3 className="font-medium mb-4 flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-teal-600" />
                    Skill Confidence Matrix
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    {verificationResult.skillResults.map((skill: SkillConfidenceResult) => (
                      <div key={skill.skillId} className="p-4 border rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-medium">{skill.skillName}</span>
                          {getConfidenceBadge(skill.confidenceScore)}
                        </div>
                        <Progress value={skill.confidenceScore * 100} className="h-2 mb-2" />
                        <div className="flex justify-between text-sm text-gray-500">
                          <span>Evidence: {Math.round(skill.evidenceCoverage * 100)}%</span>
                          {skill.roleBenchmark && (
                            <span className={skill.roleBenchmark.meetsMinimum ? "text-green-600" : "text-amber-600"}>
                              {skill.roleBenchmark.meetsMinimum ? "Meets benchmark" : "Below benchmark"}
                            </span>
                          )}
                        </div>
                        {skill.riskFlags.length > 0 && (
                          <div className="mt-2">
                            {skill.riskFlags.map((flag, i) => (
                              <Badge key={i} variant="outline" className="text-xs mr-1 mb-1">
                                <AlertTriangle className="h-3 w-3 mr-1" />
                                {flag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cultural Fit */}
                {verificationResult.culturalFitScore !== undefined && (
                  <div className="mb-8">
                    <h3 className="font-medium mb-4 flex items-center gap-2">
                      <Users className="h-5 w-5 text-purple-600" />
                      Cultural Alignment
                    </h3>
                    <div className="p-4 bg-purple-50 rounded-lg">
                      <div className="flex justify-between items-center mb-4">
                        <span>Cultural Fit Score</span>
                        <span className={`text-xl font-bold ${getConfidenceColor(verificationResult.culturalFitScore)}`}>
                          {Math.round(verificationResult.culturalFitScore * 100)}%
                        </span>
                      </div>
                      {verificationResult.culturalAlignment && (
                        <div className="space-y-2">
                          {verificationResult.culturalAlignment.map((trait: any) => (
                            <div key={trait.traitName} className="flex justify-between text-sm">
                              <span>{trait.traitName}</span>
                              <span className={trait.gap < 0.2 ? "text-green-600" : "text-amber-600"}>
                                Gap: {Math.round(trait.gap * 100)}%
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Risk Indicators */}
                {verificationResult.riskIndicators.length > 0 && (
                  <div className="mb-8">
                    <h3 className="font-medium mb-4 flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                      Areas for Improvement
                    </h3>
                    <div className="space-y-2">
                      {verificationResult.riskIndicators.map((risk: string, i: number) => (
                        <div key={i} className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg">
                          <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
                          <span className="text-sm">{risk}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missing Signals */}
                {verificationResult.missingSignals.length > 0 && (
                  <div className="mb-8">
                    <h3 className="font-medium mb-4">Missing Verification</h3>
                    <div className="space-y-2">
                      {verificationResult.missingSignals.map((signal: string, i: number) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-gray-500">
                          <div className="w-2 h-2 rounded-full bg-gray-300" />
                          {signal}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-4">
                  <Button 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => setLocation("/talent-dashboard")}
                  >
                    Go to Dashboard
                  </Button>
                  <Button 
                    className="flex-1 bg-teal-600 hover:bg-teal-700"
                    onClick={() => {
                      setStep("role_selection");
                      setSelectedRoleId("");
                      setCurrentSkillIndex(0);
                      setSkillResults([]);
                      setCulturalResponses([]);
                      setVerificationResult(null);
                    }}
                  >
                    Verify Another Role
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
