import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  ArrowLeft, Loader2, Briefcase, MapPin, Building, Clock, 
  CheckCircle2, AlertTriangle, Search, Filter, Star, Sparkles,
  DollarSign, Calendar, ExternalLink, Heart, HeartOff
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface JobMatchesPageProps {
  user: any;
  profile: any;
}

export default function JobMatchesPage({ user, profile }: JobMatchesPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("match");
  const [savedJobs, setSavedJobs] = useState<string[]>([]);

  const { data: matchData, isLoading, refetch } = useQuery<any>({
    queryKey: ['/api/ai/match', profile?.id],
    queryFn: async () => {
      const response = await fetch('/api/ai/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ talentId: user?.id, profileId: profile?.id }),
      });
      return response.json();
    },
    enabled: !!profile?.id,
  });

  const toggleSaveJob = (jobId: string) => {
    setSavedJobs(prev => 
      prev.includes(jobId) 
        ? prev.filter(id => id !== jobId)
        : [...prev, jobId]
    );
  };

  const matches = matchData?.matches || [];
  
  const filteredMatches = matches
    .filter((match: any) => 
      match.jobTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      match.companyName?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a: any, b: any) => {
      if (sortBy === "match") return b.matchScore - a.matchScore;
      if (sortBy === "confidence") return b.confidence - a.confidence;
      return 0;
    });

  const getMatchColor = (score: number) => {
    if (score >= 80) return "text-green-600 bg-green-100";
    if (score >= 60) return "text-yellow-600 bg-yellow-100";
    return "text-orange-600 bg-orange-100";
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600 mb-4" />
          <p className="text-muted-foreground">Analyzing your profile for matches...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Sparkles className="h-8 w-8 text-teal-600" />
              AI Job Matches
            </h1>
            <p className="text-muted-foreground mt-1">
              {matchData?.totalJobs || 0} positions analyzed • Last updated: just now
            </p>
          </div>
        </div>
        <Button onClick={() => refetch()} variant="outline" data-testid="button-refresh-matches">
          <Sparkles className="h-4 w-4 mr-2" />
          Refresh Matches
        </Button>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search jobs or companies..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-jobs"
          />
        </div>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-[180px]" data-testid="select-sort">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="match">Match Score</SelectItem>
            <SelectItem value="confidence">Confidence</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredMatches.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-semibold mb-2">No matches found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery 
                ? "Try adjusting your search terms"
                : "Complete your profile to get better job matches"}
            </p>
            <Link href="/">
              <Button data-testid="button-update-profile">Update Profile</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredMatches.map((match: any, index: number) => (
            <Card 
              key={match.jobId || index} 
              className="hover:border-teal-300 transition-colors"
              data-testid={`job-match-${index}`}
            >
              <CardContent className="pt-6">
                <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                  <div className="flex-shrink-0">
                    <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center text-white text-xl font-bold">
                      {match.companyName?.charAt(0) || "?"}
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-semibold" data-testid={`text-job-title-${index}`}>
                          {match.jobTitle || "Position"}
                        </h3>
                        <p className="text-teal-600 font-medium" data-testid={`text-company-name-${index}`}>
                          {match.companyName || "Company"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`px-4 py-2 rounded-full font-bold ${getMatchColor(match.matchScore)}`}>
                          {match.matchScore}% Match
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleSaveJob(match.jobId)}
                          data-testid={`button-save-job-${index}`}
                        >
                          {savedJobs.includes(match.jobId) ? (
                            <Heart className="h-5 w-5 text-red-500 fill-red-500" />
                          ) : (
                            <Heart className="h-5 w-5" />
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-4 w-4" />
                        <span>MENA Region</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        <span>Full-time</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        <span>Posted recently</span>
                      </div>
                    </div>

                    <p className="text-sm mt-3">{match.explanation}</p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="text-sm text-muted-foreground mr-2">Matching skills:</span>
                      {match.matchingSkills?.slice(0, 5).map((skill: string, i: number) => (
                        <Badge key={i} variant="secondary" className="bg-green-100 text-green-700">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          {skill}
                        </Badge>
                      ))}
                    </div>

                    {match.missingSkills?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className="text-sm text-muted-foreground mr-2">Skills to develop:</span>
                        {match.missingSkills?.slice(0, 3).map((skill: string, i: number) => (
                          <Badge key={i} variant="outline" className="text-orange-600 border-orange-300">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {match.riskFactors?.length > 0 && (
                      <div className="mt-3 p-3 bg-orange-50 rounded-lg">
                        <p className="text-sm font-medium text-orange-800 mb-1">Considerations:</p>
                        <ul className="text-sm text-orange-700 space-y-1">
                          {match.riskFactors.map((risk: string, i: number) => (
                            <li key={i} className="flex items-center gap-2">
                              <AlertTriangle className="h-3 w-3" />
                              {risk}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-4 flex items-center gap-3">
                      <Button data-testid={`button-apply-${index}`}>
                        Apply Now
                        <ExternalLink className="h-4 w-4 ml-2" />
                      </Button>
                      <Button variant="outline" data-testid={`button-view-details-${index}`}>
                        View Details
                      </Button>
                      <div className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
                        <Star className="h-4 w-4" />
                        <span>Confidence: {match.confidence}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {savedJobs.length > 0 && (
        <div className="fixed bottom-6 right-6">
          <Button className="shadow-lg" data-testid="button-view-saved">
            <Heart className="h-4 w-4 mr-2 fill-current" />
            {savedJobs.length} Saved Jobs
          </Button>
        </div>
      )}
    </div>
  );
}
