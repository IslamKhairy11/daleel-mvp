import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart3, Users, Shield, AlertTriangle, CheckCircle, 
  Target, Globe, Briefcase, TrendingUp, ChevronLeft,
  Eye, Star, Filter
} from "lucide-react";
import DaleelyChatbot from "@/components/employer/DaleelyChatbot";

interface Role {
  id: string;
  roleName: string;
  industry: string;
  seniority: string;
  market: string;
  description: string;
}

interface CandidateMatch {
  candidateId: string;
  candidateName: string;
  profileId: string;
  overallScore: number;
  skillConfidence: number;
  culturalFit: number;
  evidenceCoverage: number;
  riskIndicators: string[];
  skillMatrix: {
    skillName: string;
    confidence: number;
    meetsMinimum: boolean;
    isRequired: boolean;
  }[];
  culturalAlignment: {
    traitName: string;
    score: number;
    idealScore: number;
    gap: number;
  }[];
}

export default function CandidateComparison() {
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [selectedMarket, setSelectedMarket] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("overallScore");
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);

  const { data: roles = [] } = useQuery<Role[]>({
    queryKey: ["/api/role-verification/roles"],
  });

  const { data: candidates = [], isLoading } = useQuery<CandidateMatch[]>({
    queryKey: ["/api/employer/candidates", selectedRoleId],
    queryFn: async () => {
      const res = await fetch(`/api/employer/candidates/${selectedRoleId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch candidates");
      return res.json();
    },
    enabled: !!selectedRoleId,
  });

  const filteredRoles = roles.filter(r => 
    selectedMarket === "all" || !selectedMarket || r.market === selectedMarket || r.market === 'global'
  );

  const sortedCandidates = [...candidates].sort((a, b) => {
    switch (sortBy) {
      case "skillConfidence": return b.skillConfidence - a.skillConfidence;
      case "culturalFit": return b.culturalFit - a.culturalFit;
      case "evidenceCoverage": return b.evidenceCoverage - a.evidenceCoverage;
      default: return b.overallScore - a.overallScore;
    }
  });

  const getConfidenceColor = (score: number) => {
    if (score >= 0.75) return "text-green-600";
    if (score >= 0.5) return "text-amber-600";
    return "text-red-600";
  };

  const getConfidenceBg = (score: number) => {
    if (score >= 0.75) return "bg-green-100";
    if (score >= 0.5) return "bg-amber-100";
    return "bg-red-100";
  };

  const markets = [
    { value: "all", label: "All Markets" },
    { value: "mena", label: "MENA Region" },
    { value: "gcc", label: "GCC Countries" },
    { value: "europe", label: "Europe" },
    { value: "north_america", label: "North America" },
    { value: "asia_pacific", label: "Asia Pacific" },
    { value: "global", label: "Global" },
  ];

  const toggleCandidateSelection = (candidateId: string) => {
    setSelectedCandidates(prev => 
      prev.includes(candidateId) 
        ? prev.filter(id => id !== candidateId)
        : [...prev, candidateId]
    );
  };

  const comparisonCandidates = sortedCandidates.filter(c => 
    selectedCandidates.includes(c.candidateId)
  );

  return (
    <div className="min-h-screen bg-enterprise-gradient">
      {/* Professional Navigation */}
      <nav className="bg-white/80 backdrop-blur-sm border-b border-gray-200 px-4 py-4 sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/employer/dashboard">
              <Button variant="outline" size="sm" className="gap-2 hover:border-teal-300">
                <ChevronLeft className="h-4 w-4" />
                Dashboard
              </Button>
            </Link>
            <div>
              <span className="text-xl font-bold bg-gradient-to-r from-teal-600 to-teal-500 bg-clip-text text-transparent">Candidate Comparison</span>
              <p className="text-xs text-gray-500 hidden md:block">Role-based skills & cultural fit analysis</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 text-sm text-gray-500">
            <BarChart3 className="h-4 w-4 text-teal-500" />
            <span>AI-Powered Matching</span>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8">
        {/* Filters */}
        <Card className="mb-6 shadow-lg border-0 bg-white/90 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-teal-600" />
              Role & Market Filter
            </CardTitle>
            <CardDescription>
              Select a role to see candidates ranked by their verified skill confidence
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Market</label>
                <Select value={selectedMarket} onValueChange={setSelectedMarket}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select market" />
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

              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-700 mb-2 block">Target Role</label>
                <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role to compare candidates" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredRoles.map(role => (
                      <SelectItem key={role.id} value={role.id}>
                        <div className="flex items-center gap-2">
                          <Briefcase className="h-4 w-4" />
                          {role.roleName} ({role.seniority})
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Sort By</label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="overallScore">Overall Score</SelectItem>
                    <SelectItem value="skillConfidence">Skill Confidence</SelectItem>
                    <SelectItem value="culturalFit">Cultural Fit</SelectItem>
                    <SelectItem value="evidenceCoverage">Evidence Coverage</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Candidate Comparison View */}
        {selectedCandidates.length >= 2 && (
          <Card className="mb-6 border-teal-200 bg-teal-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-teal-600" />
                Side-by-Side Comparison ({selectedCandidates.length} candidates)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-4 font-medium">Metric</th>
                      {comparisonCandidates.map(c => (
                        <th key={c.candidateId} className="text-center py-2 px-4 font-medium">
                          {c.candidateName}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b">
                      <td className="py-3 px-4">Overall Score</td>
                      {comparisonCandidates.map(c => (
                        <td key={c.candidateId} className="text-center py-3 px-4">
                          <span className={`text-xl font-bold ${getConfidenceColor(c.overallScore)}`}>
                            {Math.round(c.overallScore * 100)}%
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b">
                      <td className="py-3 px-4">Skill Confidence</td>
                      {comparisonCandidates.map(c => (
                        <td key={c.candidateId} className="text-center py-3 px-4">
                          <span className={getConfidenceColor(c.skillConfidence)}>
                            {Math.round(c.skillConfidence * 100)}%
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b">
                      <td className="py-3 px-4">Cultural Fit</td>
                      {comparisonCandidates.map(c => (
                        <td key={c.candidateId} className="text-center py-3 px-4">
                          <span className={getConfidenceColor(c.culturalFit)}>
                            {Math.round(c.culturalFit * 100)}%
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b">
                      <td className="py-3 px-4">Evidence Coverage</td>
                      {comparisonCandidates.map(c => (
                        <td key={c.candidateId} className="text-center py-3 px-4">
                          <span className={getConfidenceColor(c.evidenceCoverage)}>
                            {Math.round(c.evidenceCoverage * 100)}%
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-4">Risk Indicators</td>
                      {comparisonCandidates.map(c => (
                        <td key={c.candidateId} className="text-center py-3 px-4">
                          {c.riskIndicators.length === 0 ? (
                            <CheckCircle className="h-5 w-5 text-green-600 mx-auto" />
                          ) : (
                            <div className="flex items-center justify-center gap-1">
                              <AlertTriangle className="h-5 w-5 text-amber-600" />
                              <span className="text-sm">{c.riskIndicators.length}</span>
                            </div>
                          )}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-4"
                onClick={() => setSelectedCandidates([])}
              >
                Clear Selection
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Candidate List */}
        {selectedRoleId && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {isLoading ? "Loading candidates..." : `${sortedCandidates.length} Candidates Found`}
              </h2>
              {selectedCandidates.length > 0 && (
                <Badge className="bg-teal-100 text-teal-800">
                  {selectedCandidates.length} selected for comparison
                </Badge>
              )}
            </div>

            {sortedCandidates.length === 0 && !isLoading ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No candidates found for this role</p>
                  <p className="text-sm text-gray-400 mt-2">
                    Candidates need to complete role verification to appear here
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {sortedCandidates.map((candidate, index) => (
                  <Card 
                    key={candidate.candidateId}
                    className={`transition-all ${
                      selectedCandidates.includes(candidate.candidateId) 
                        ? "ring-2 ring-teal-500" 
                        : ""
                    }`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          {/* Rank */}
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            index === 0 ? "bg-amber-100 text-amber-800" :
                            index === 1 ? "bg-gray-200 text-gray-700" :
                            index === 2 ? "bg-orange-100 text-orange-800" :
                            "bg-gray-100 text-gray-600"
                          }`}>
                            {index < 3 ? <Star className="h-5 w-5" /> : <span className="font-medium">{index + 1}</span>}
                          </div>

                          <div>
                            <h3 className="font-semibold text-lg">{candidate.candidateName}</h3>
                            <div className="flex items-center gap-4 mt-2">
                              <div className="flex items-center gap-1">
                                <Target className="h-4 w-4 text-teal-600" />
                                <span className={`font-medium ${getConfidenceColor(candidate.overallScore)}`}>
                                  {Math.round(candidate.overallScore * 100)}% Match
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Shield className="h-4 w-4 text-blue-600" />
                                <span className="text-sm text-gray-600">
                                  {Math.round(candidate.skillConfidence * 100)}% Skills
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Users className="h-4 w-4 text-purple-600" />
                                <span className="text-sm text-gray-600">
                                  {Math.round(candidate.culturalFit * 100)}% Culture
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {candidate.riskIndicators.length > 0 && (
                            <Badge variant="outline" className="text-amber-600 border-amber-300">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              {candidate.riskIndicators.length} risks
                            </Badge>
                          )}
                          <Button 
                            variant={selectedCandidates.includes(candidate.candidateId) ? "default" : "outline"}
                            size="sm"
                            onClick={() => toggleCandidateSelection(candidate.candidateId)}
                          >
                            {selectedCandidates.includes(candidate.candidateId) ? "Selected" : "Compare"}
                          </Button>
                          <Link href={`/employer/candidate/${candidate.profileId}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </div>

                      {/* Skill Matrix Preview */}
                      {candidate.skillMatrix && candidate.skillMatrix.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <div className="flex flex-wrap gap-2">
                            {candidate.skillMatrix.slice(0, 5).map(skill => (
                              <div 
                                key={skill.skillName}
                                className={`px-3 py-1 rounded-full text-sm ${getConfidenceBg(skill.confidence)} ${getConfidenceColor(skill.confidence)}`}
                              >
                                {skill.skillName}: {Math.round(skill.confidence * 100)}%
                                {skill.isRequired && !skill.meetsMinimum && (
                                  <AlertTriangle className="h-3 w-3 inline ml-1" />
                                )}
                              </div>
                            ))}
                            {candidate.skillMatrix.length > 5 && (
                              <span className="text-sm text-gray-500 py-1">
                                +{candidate.skillMatrix.length - 5} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Risk Indicators */}
                      {candidate.riskIndicators.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <div className="flex flex-wrap gap-2">
                            {candidate.riskIndicators.map((risk, i) => (
                              <Badge key={i} variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">
                                {risk}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {!selectedRoleId && (
          <Card>
            <CardContent className="py-16 text-center">
              <Target className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-gray-600 mb-2">Select a Role to Get Started</h3>
              <p className="text-gray-500 max-w-md mx-auto">
                Choose a target role above to see candidates ranked by their verified skill confidence, 
                cultural fit, and evidence coverage.
              </p>
            </CardContent>
          </Card>
        )}
      </main>
      <DaleelyChatbot currentPage="Compare Candidates" selectedCandidates={selectedCandidates} />
    </div>
  );
}
