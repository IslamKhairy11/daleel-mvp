import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  User, Briefcase, Award, Code, BookOpen, MapPin, Mail, Phone, Globe,
  Calendar, Building, Star, Clock, ArrowLeft, Edit3, Loader2,
  CheckCircle2, AlertCircle, Circle, Github, Linkedin, ExternalLink,
  Share2, Copy, Eye, EyeOff, Twitter
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Dialog, DialogContent, DialogDescription, DialogHeader, 
  DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface CareerTwinPageProps {
  user: any;
  profile: any;
}

export default function CareerTwinPage({ user, profile }: CareerTwinPageProps) {
  const { toast } = useToast();
  
  const { data: talentData, isLoading } = useQuery<any>({
    queryKey: [`/api/talent/profile/${profile?.id}`],
    enabled: !!profile?.id,
  });

  const { data: statusData } = useQuery<any>({
    queryKey: [`/api/digital-twin/${profile?.id}/status`],
    enabled: !!profile?.id,
  });

  const [showShareDialog, setShowShareDialog] = useState(false);

  const connectMutation = useMutation({
    mutationFn: async (provider: string) => {
      const response = await apiRequest("GET", `/api/oauth/${provider}/connect`, undefined);
      return response.json();
    },
    onSuccess: (data) => {
      if (data.authUrl) {
        window.location.href = data.authUrl;
      } else if (data.error) {
        toast({
          title: "Connection Error",
          description: data.message || "Failed to initiate connection.",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect. Please try again.",
        variant: "destructive",
      });
    },
  });

  const [localUsername, setLocalUsername] = useState<string | null>(null);
  
  const visibilityMutation = useMutation({
    mutationFn: async (isPublic: boolean) => {
      const response = await apiRequest("PUT", `/api/talent/profile/${profile?.id}/visibility`, { isPublic });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/talent/profile/${profile?.id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      if (data.username) {
        setLocalUsername(data.username);
      }
      toast({
        title: data.isPublic ? "Profile Now Public" : "Profile Now Private",
        description: data.isPublic 
          ? "Your Career Digital Twin is now shareable!" 
          : "Your profile is no longer publicly visible.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update visibility.",
        variant: "destructive",
      });
    },
  });

  const isPublic = talentData?.isPublic || false;
  const publicSlug = talentData?.publicSlug;
  const shareUsername = localUsername || user?.username;
  const shareUrl = shareUsername ? `${window.location.origin}/p/${shareUsername}` : '';

  const copyToClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      toast({
        title: "Link Copied!",
        description: "Share link copied to clipboard.",
      });
    } catch {
      toast({
        title: "Copy Failed",
        description: "Please copy the link manually.",
        variant: "destructive",
      });
    }
  };

  const shareToLinkedIn = () => {
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
    window.open(url, '_blank', 'width=600,height=400');
  };

  const shareToTwitter = () => {
    const text = `Check out my Career Digital Twin on Daleel.ai!`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;
    window.open(url, '_blank', 'width=600,height=400');
  };

  const twin = talentData?.careerDigitalTwin || {};
  
  // Map data from CV parser structure to display structure
  const personalInfo = twin.personal_info || {};
  const professionalSummary = twin.professional_summary || {};
  const rawSkills = twin.skills || {};
  
  // Build identity from personal_info + professional_summary
  const identity = {
    full_name: personalInfo.full_name || profile?.fullName || '',
    professional_headline: professionalSummary.title || '',
    location: personalInfo.location || profile?.location || '',
    email: personalInfo.contact?.email || profile?.email || '',
    phone: personalInfo.contact?.phone || '',
    portfolio_url: personalInfo.contact?.linkedin || '',
  };
  
  // Handle technical_skills - can be array or object
  const technicalSkills = rawSkills.technical_skills 
    ? (Array.isArray(rawSkills.technical_skills) 
        ? rawSkills.technical_skills 
        : Object.values(rawSkills.technical_skills).flat())
    : [];
    
  const skills = {
    technical_skills: technicalSkills,
    soft_skills: Array.isArray(rawSkills.soft_skills) ? rawSkills.soft_skills : [],
    certifications: Array.isArray(twin.certifications) ? twin.certifications : [],
  };
  
  // Map work experience
  const workHistory = Array.isArray(twin.work_experience) 
    ? twin.work_experience.map((exp: any) => ({
        title: exp.position || exp.title,
        company: exp.company,
        duration: exp.start_date && exp.end_date 
          ? `${exp.start_date} - ${exp.end_date}` 
          : exp.start_date || '',
        description: exp.description,
      }))
    : [];
  const experience = { work_history: workHistory };
  
  // Map certifications 
  const certifications = { 
    list: Array.isArray(twin.certifications) ? twin.certifications : [] 
  };
  
  // Map projects
  const projectList = Array.isArray(twin.projects) 
    ? twin.projects.map((proj: any) => ({
        name: proj.project_name || proj.name,
        description: proj.key_achievements?.join(', ') || proj.description || '',
        type: proj.role || '',
        tools: proj.tools_used || [],
      }))
    : [];
  const projects = { portfolio: projectList };
  
  // Map education
  const degrees = Array.isArray(twin.education) 
    ? twin.education.map((edu: any) => ({
        degree: edu.degree,
        institution: edu.institution,
        field: edu.field_of_study,
        year: edu.graduation_date,
      }))
    : [];
  const education = { degrees };
  
  const culturalFit = twin.cultural_fit || {};
  const performanceMetrics = twin.performance_metrics || {};
  const realTimeData = twin.real_time_data || {};

  const getIntegrationStatus = (name: string) => {
    const integration = statusData?.integrations?.[name];
    if (!integration) return { connected: false, status: "disconnected" };
    return integration;
  };

  const StatusIndicator = ({ connected, status }: { connected: boolean; status: string }) => {
    if (connected && status === "synced") {
      return <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" data-testid="status-synced" />;
    }
    if (connected) {
      return <div className="w-2 h-2 rounded-full bg-yellow-500" data-testid="status-syncing" />;
    }
    return <div className="w-2 h-2 rounded-full bg-gray-300" data-testid="status-disconnected" />;
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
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
            <h1 className="text-3xl font-bold text-foreground">Career Digital Twin</h1>
            <p className="text-muted-foreground mt-1">
              Your comprehensive professional profile
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-full text-sm">
            <span className="text-muted-foreground">Completeness:</span>
            <span className="font-semibold text-foreground">{statusData?.completenessScore || 0}%</span>
          </div>
          <Dialog open={showShareDialog} onOpenChange={setShowShareDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2" data-testid="button-share-twin">
                <Share2 className="h-4 w-4" />
                Share
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Share Your Career Digital Twin</DialogTitle>
                <DialogDescription>
                  Make your profile public and share it with potential employers.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div className="flex items-center gap-3">
                    {isPublic ? (
                      <Eye className="h-5 w-5 text-teal-600" />
                    ) : (
                      <EyeOff className="h-5 w-5 text-muted-foreground" />
                    )}
                    <div>
                      <Label htmlFor="visibility-toggle" className="font-medium">
                        {isPublic ? "Public Profile" : "Private Profile"}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {isPublic 
                          ? "Anyone with the link can view your profile" 
                          : "Only you can see your profile"}
                      </p>
                    </div>
                  </div>
                  <Switch
                    id="visibility-toggle"
                    checked={isPublic}
                    onCheckedChange={(checked) => visibilityMutation.mutate(checked)}
                    disabled={visibilityMutation.isPending}
                    data-testid="switch-visibility"
                  />
                </div>
                
                {isPublic && shareUrl && (
                  <>
                    <div className="space-y-2">
                      <Label>Your shareable link</Label>
                      <div className="flex gap-2">
                        <Input 
                          value={shareUrl} 
                          readOnly 
                          className="text-sm bg-background"
                          data-testid="input-share-url"
                        />
                        <Button 
                          variant="outline" 
                          size="icon"
                          onClick={copyToClipboard}
                          data-testid="button-copy-link"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="pt-2">
                      <Label className="mb-2 block">Share on social media</Label>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          className="flex-1 gap-2"
                          onClick={shareToLinkedIn}
                          data-testid="button-share-linkedin"
                        >
                          <Linkedin className="h-4 w-4 text-[#0A66C2]" />
                          LinkedIn
                        </Button>
                        <Button 
                          variant="outline" 
                          className="flex-1 gap-2"
                          onClick={shareToTwitter}
                          data-testid="button-share-twitter"
                        >
                          <Twitter className="h-4 w-4" />
                          X / Twitter
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </DialogContent>
          </Dialog>
          <Link href="/">
            <Button variant="outline" className="gap-2" data-testid="button-edit-twin">
              <Edit3 className="h-4 w-4" />
              Edit
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center text-white text-3xl font-bold mb-4">
                  {identity.full_name?.charAt(0) || "U"}
                </div>
                <h2 className="text-xl font-semibold" data-testid="text-user-name">
                  {identity.full_name || "Your Name"}
                </h2>
                <p className="text-teal-600 font-medium" data-testid="text-user-headline">
                  {identity.professional_headline || "Your Professional Title"}
                </p>
                <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>{identity.location || "Location not set"}</span>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {identity.email && (
                  <div className="flex items-center gap-3 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{identity.email}</span>
                  </div>
                )}
                {identity.phone && (
                  <div className="flex items-center gap-3 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{identity.phone}</span>
                  </div>
                )}
                {identity.portfolio_url && (
                  <a 
                    href={identity.portfolio_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 text-sm text-teal-600 hover:underline"
                  >
                    <Globe className="h-4 w-4" />
                    <span>Portfolio</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-teal-200 bg-gradient-to-br from-teal-50/50 to-white">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Circle className="h-4 w-4 text-teal-600" />
                Connect Your Accounts
              </CardTitle>
              <CardDescription>
                Enhance your Career Digital Twin by connecting external platforms
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(() => {
                const allIntegrations = ["linkedin", "github", "autodesk", "google_calendar", "coursera"];
                const connectedCount = allIntegrations.filter(i => getIntegrationStatus(i).connected).length;
                
                return (
                  <>
                    {connectedCount === 0 && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                        <p className="text-sm text-amber-800">
                          Connect your professional accounts to auto-populate your profile and unlock AI-powered matching.
                        </p>
                      </div>
                    )}
                    {connectedCount > 0 && connectedCount < allIntegrations.length && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                        <p className="text-sm text-blue-800">
                          {connectedCount} of {allIntegrations.length} platforms connected. Add more for better match accuracy.
                        </p>
                      </div>
                    )}
                  </>
                );
              })()}
              
              {["linkedin", "github", "autodesk", "google_calendar", "coursera"].map((integration) => {
                const status = getIntegrationStatus(integration);
                const icons: Record<string, any> = {
                  linkedin: Linkedin,
                  github: Github,
                  autodesk: Building,
                  google_calendar: Calendar,
                  coursera: BookOpen,
                };
                const Icon = icons[integration] || Circle;
                const names: Record<string, string> = {
                  linkedin: "LinkedIn",
                  github: "GitHub",
                  autodesk: "Autodesk",
                  google_calendar: "Google Calendar",
                  coursera: "Coursera",
                };
                
                return (
                  <div key={integration} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                    <div className="flex items-center gap-3">
                      <Icon className={`h-4 w-4 ${status.connected ? 'text-teal-600' : 'text-muted-foreground'}`} />
                      <span className="text-sm font-medium">{names[integration]}</span>
                    </div>
                    {status.connected ? (
                      <div className="flex items-center gap-2" data-testid={`status-connected-${integration}`}>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        <span className="text-xs text-green-600">Connected</span>
                      </div>
                    ) : (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="h-7 text-xs border-teal-300 text-teal-600 hover:bg-teal-50"
                        onClick={() => connectMutation.mutate(integration)}
                        disabled={connectMutation.isPending}
                        data-testid={`button-connect-${integration}`}
                      >
                        {connectMutation.isPending ? "Connecting..." : "Connect"}
                      </Button>
                    )}
                  </div>
                );
              })}
              
              <Link href="/settings" className="block mt-4">
                <Button variant="default" className="w-full bg-teal-600 hover:bg-teal-700" data-testid="button-manage-connections">
                  Manage All Connections
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Star className="h-4 w-4" />
                Readiness Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Overall Readiness</span>
                  <span className="font-semibold">{performanceMetrics.readiness_score || 0}%</span>
                </div>
                <Progress value={performanceMetrics.readiness_score || 0} className="h-2" />
                
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-teal-600">
                      {professionalSummary.years_of_experience || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Years Exp.</div>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-teal-600">
                      {skills.technical_skills?.length || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Skills</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Tabs defaultValue="skills" className="w-full">
            <TabsList className="w-full grid grid-cols-5 mb-6">
              <TabsTrigger value="skills" data-testid="tab-skills">Skills</TabsTrigger>
              <TabsTrigger value="experience" data-testid="tab-experience">Experience</TabsTrigger>
              <TabsTrigger value="projects" data-testid="tab-projects">Projects</TabsTrigger>
              <TabsTrigger value="education" data-testid="tab-education">Education</TabsTrigger>
              <TabsTrigger value="cultural" data-testid="tab-cultural">Cultural Fit</TabsTrigger>
            </TabsList>

            <TabsContent value="skills">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Code className="h-5 w-5" />
                    Technical Skills
                  </CardTitle>
                  <CardDescription>
                    Your verified and self-reported technical competencies
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {skills.technical_skills?.map((skill: any, index: number) => (
                      <div key={index} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{skill.name}</span>
                            {skill.verified && (
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            )}
                          </div>
                          <Badge variant={skill.proficiency === "expert" ? "default" : "secondary"}>
                            {skill.proficiency}
                          </Badge>
                        </div>
                        <Progress value={(skill.proficiency_score || 50)} className="h-1.5" />
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{skill.years_of_experience || 0} years experience</span>
                          {skill.last_used && (
                            <span>Last used: {skill.last_used}</span>
                          )}
                        </div>
                      </div>
                    )) || (
                      <div className="text-center py-8 text-muted-foreground">
                        <Code className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p>No skills added yet</p>
                        <Link href="/">
                          <Button variant="link" className="mt-2">Add Skills</Button>
                        </Link>
                      </div>
                    )}
                  </div>

                  {skills.soft_skills?.length > 0 && (
                    <div className="mt-8 pt-6 border-t">
                      <h4 className="font-medium mb-4">Soft Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {skills.soft_skills.map((skill: string, index: number) => (
                          <Badge key={index} variant="outline">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="experience">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Briefcase className="h-5 w-5" />
                    Work Experience
                  </CardTitle>
                  <CardDescription>
                    {professionalSummary.years_of_experience || experience.work_history?.length || 0} years of professional experience
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-6">
                      {experience.work_history?.length > 0 ? experience.work_history.map((position: any, index: number) => (
                        <div key={index} className="relative pl-6 pb-6 border-l-2 border-teal-200 last:border-transparent last:pb-0">
                          <div className="absolute left-[-9px] top-0 w-4 h-4 rounded-full bg-teal-600" />
                          <div className="space-y-2">
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className="font-semibold">{position.title}</h4>
                                <p className="text-teal-600">{position.company}</p>
                              </div>
                            </div>
                            {position.duration && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                <span>{position.duration}</span>
                              </div>
                            )}
                            {position.description && (
                              <p className="text-sm mt-2">{position.description}</p>
                            )}
                          </div>
                        </div>
                      )) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <Briefcase className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p>No work experience added yet</p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="projects">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building className="h-5 w-5" />
                    Projects Portfolio
                  </CardTitle>
                  <CardDescription>
                    Notable projects you've worked on
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4">
                    {projects.portfolio?.length > 0 ? projects.portfolio.map((project: any, index: number) => (
                      <div key={index} className="p-4 border rounded-lg hover:border-teal-300 transition-colors">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-semibold">{project.name}</h4>
                            <p className="text-sm text-muted-foreground">{project.type}</p>
                          </div>
                        </div>
                        {project.description && <p className="text-sm mt-2">{project.description}</p>}
                        {project.tools?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {project.tools.map((tech: string, i: number) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {tech}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    )) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <Building className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p>No projects added yet</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="education">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    Education & Certifications
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-medium mb-4">Education</h4>
                      {education.degrees?.map((degree: any, index: number) => (
                        <div key={index} className="flex items-start gap-4 p-4 border rounded-lg mb-3">
                          <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                            <BookOpen className="h-5 w-5 text-teal-600" />
                          </div>
                          <div>
                            <h5 className="font-semibold">{degree.degree} in {degree.field}</h5>
                            <p className="text-teal-600">{degree.institution}</p>
                            <p className="text-sm text-muted-foreground">
                              {degree.start_year} - {degree.end_year}
                              {degree.gpa && ` • GPA: ${degree.gpa}`}
                            </p>
                          </div>
                        </div>
                      )) || (
                        <p className="text-muted-foreground text-sm">No education records added</p>
                      )}
                    </div>

                    <div className="pt-4 border-t">
                      <h4 className="font-medium mb-4">Certifications</h4>
                      <div className="grid gap-3">
                        {certifications.list?.length > 0 ? certifications.list.map((cert: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-3">
                              <Award className="h-5 w-5 text-teal-600" />
                              <div>
                                <p className="font-medium">{cert.name}</p>
                                {cert.year && (
                                  <p className="text-sm text-muted-foreground">{cert.year}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        )) : (
                          <p className="text-muted-foreground text-sm">No certifications added</p>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="cultural">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Cultural Fit Profile
                  </CardTitle>
                  <CardDescription>
                    Your work style and cultural preferences
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {culturalFit.archetype ? (
                    <div className="space-y-6">
                      <div className="flex items-center gap-4 p-4 bg-teal-50 rounded-lg">
                        <div className="w-16 h-16 rounded-full bg-teal-600 flex items-center justify-center text-white text-2xl font-bold">
                          {culturalFit.archetype.charAt(0)}
                        </div>
                        <div>
                          <h3 className="text-xl font-semibold">{culturalFit.archetype}</h3>
                          <p className="text-muted-foreground">
                            {culturalFit.archetype === "Innovator" && "You drive change and creative solutions"}
                            {culturalFit.archetype === "Collaborator" && "You excel in team environments"}
                            {culturalFit.archetype === "Analyst" && "You bring data-driven precision"}
                            {culturalFit.archetype === "Leader" && "You guide teams and inspire others"}
                            {culturalFit.archetype === "Specialist" && "You bring deep expertise and mastery"}
                            {culturalFit.archetype === "Balanced Professional" && "You adapt to varied work situations"}
                          </p>
                        </div>
                      </div>

                      {culturalFit.cultural_fit_vector && (
                        <div>
                          <h4 className="font-medium mb-3">Cultural Fit Scores</h4>
                          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                            {Object.entries(culturalFit.cultural_fit_vector).map(([key, value]: [string, any]) => (
                              <div key={key} className="bg-gray-50 rounded-lg p-3 text-center">
                                <div className="text-xl font-bold text-teal-600 mb-1">
                                  {Math.round(Number(value) * 100)}%
                                </div>
                                <div className="text-xs text-muted-foreground capitalize">
                                  {key.replace(/_/g, " ")}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {culturalFit.work_personality && (
                        <div className="bg-purple-50 rounded-lg p-4">
                          <h4 className="font-medium text-purple-700 mb-3">Work Personality</h4>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {Object.entries(culturalFit.work_personality).map(([key, value]: [string, any]) => (
                              <div key={key} className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 capitalize">{key.replace(/_/g, " ")}</span>
                                <span className="text-sm font-medium">{Math.round(Number(value) * 100)}%</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {culturalFit.motivation_drivers && (
                        <div className="bg-teal-50 rounded-lg p-4">
                          <h4 className="font-medium text-teal-700 mb-3">Motivation Drivers</h4>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {Object.entries(culturalFit.motivation_drivers).map(([key, value]: [string, any]) => (
                              <div key={key} className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 capitalize">{key.replace(/_/g, " ")}</span>
                                <span className="text-sm font-medium">{Math.round(Number(value) * 100)}%</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid md:grid-cols-3 gap-4">
                        {culturalFit.team_behavior?.primary_team_role && (
                          <div className="p-3 bg-green-50 rounded-lg">
                            <p className="text-sm text-green-600 mb-1">Team Role</p>
                            <p className="font-medium capitalize">{String(culturalFit.team_behavior.primary_team_role).replace(/_/g, " ")}</p>
                          </div>
                        )}
                        {culturalFit.communication_style?.conflict_response && (
                          <div className="p-3 bg-yellow-50 rounded-lg">
                            <p className="text-sm text-yellow-600 mb-1">Communication Style</p>
                            <p className="font-medium capitalize">{String(culturalFit.communication_style.conflict_response).replace(/_/g, " ")}</p>
                          </div>
                        )}
                        {culturalFit.pressure_profile?.risk_appetite && (
                          <div className="p-3 bg-red-50 rounded-lg">
                            <p className="text-sm text-red-600 mb-1">Risk Approach</p>
                            <p className="font-medium capitalize">{String(culturalFit.pressure_profile.risk_appetite).replace(/_/g, " ")}</p>
                          </div>
                        )}
                      </div>

                      {culturalFit.assessed_at && (
                        <p className="text-xs text-muted-foreground text-right">
                          Assessed on {new Date(culturalFit.assessed_at).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <User className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>Cultural profile not completed</p>
                      <Link href="/talent/cultural-assessment">
                        <Button variant="link" className="mt-2">Complete Assessment</Button>
                      </Link>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
