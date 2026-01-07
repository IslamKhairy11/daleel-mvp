import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  User, MapPin, Briefcase, Award, Code, BookOpen, Building, 
  Star, CheckCircle2, Loader2, Globe, Calendar, GraduationCap,
  ExternalLink, Linkedin, Github
} from "lucide-react";
import logoPath from "@assets/daleel.ai_-_black_logo_1766957726297.png";

export default function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();

  const { data: profileData, isLoading, error } = useQuery<any>({
    queryKey: ['/api/public/profile', username],
    queryFn: async () => {
      const response = await fetch(`/api/public/profile/${username}`);
      if (!response.ok) {
        throw new Error('Profile not found');
      }
      return response.json();
    },
    enabled: !!username,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-slate-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (error || !profileData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-slate-50 flex items-center justify-center">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-6 text-center">
            <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Profile Not Found</h2>
            <p className="text-muted-foreground">
              This profile doesn't exist or is not publicly available.
            </p>
            <Button className="mt-4" onClick={() => window.location.href = '/'} data-testid="button-go-home">
              Go to Daleel.ai
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { profile, careerDigitalTwin, verifiedSkills } = profileData;
  const twin = careerDigitalTwin || {};
  const personalInfo = twin.personal_info || {};
  const professionalSummary = twin.professional_summary || {};
  const rawSkills = twin.skills || {};
  
  // Handle technical_skills - can be array or object
  const technicalSkills = rawSkills.technical_skills 
    ? (Array.isArray(rawSkills.technical_skills) 
        ? rawSkills.technical_skills 
        : Object.values(rawSkills.technical_skills).flat())
    : [];
  const skills = { technical_skills: technicalSkills };
  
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
      }))
    : [];
  const projects = { portfolio: projectList };

  const fullName = profile?.fullName || personalInfo.full_name || 'Anonymous Talent';
  const initials = fullName.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-slate-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <img src={logoPath} alt="Daleel.ai" className="h-8" />
          </a>
          <Button variant="outline" size="sm" onClick={() => window.location.href = '/'} data-testid="button-join-daleel">
            Join Daleel.ai
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <Card className="mb-6 overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-teal-600 to-teal-700" />
          <CardContent className="relative pt-0">
            <div className="flex flex-col sm:flex-row gap-4 -mt-12">
              <Avatar className="h-24 w-24 border-4 border-white shadow-lg">
                <AvatarImage src={profile?.avatar} alt={fullName} />
                <AvatarFallback className="text-2xl bg-teal-100 text-teal-700">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="pt-4 sm:pt-14">
                <h1 className="text-2xl font-bold text-foreground" data-testid="text-profile-name">
                  {fullName}
                </h1>
                <p className="text-lg text-muted-foreground" data-testid="text-profile-title">
                  {professionalSummary.title || professionalSummary.discipline || 'AEC Professional'}
                </p>
                <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted-foreground">
                  {(profile?.location || personalInfo.location) && (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      <span data-testid="text-profile-location">{profile?.location || personalInfo.location}</span>
                    </div>
                  )}
                  {professionalSummary.years_experience && (
                    <div className="flex items-center gap-1">
                      <Briefcase className="h-4 w-4" />
                      <span>{professionalSummary.years_experience}+ years experience</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {professionalSummary.summary && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5 text-teal-600" />
                    About
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground leading-relaxed" data-testid="text-profile-summary">
                    {professionalSummary.summary}
                  </p>
                </CardContent>
              </Card>
            )}

            {Array.isArray(experience.work_history) && experience.work_history.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Briefcase className="h-5 w-5 text-teal-600" />
                    Experience
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {experience.work_history.map((job: any, i: number) => (
                    <div key={i} className="border-l-2 border-teal-200 pl-4 pb-4 last:pb-0">
                      <h4 className="font-semibold text-foreground">{job.title}</h4>
                      <p className="text-sm text-teal-600">{job.company}</p>
                      {job.duration && (
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {job.duration}
                        </p>
                      )}
                      {job.description && (
                        <p className="text-sm text-muted-foreground mt-2">{job.description}</p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {Array.isArray(projects.portfolio) && projects.portfolio.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building className="h-5 w-5 text-teal-600" />
                    Projects
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  {projects.portfolio.map((project: any, i: number) => (
                    <div key={i} className="p-4 border rounded-lg hover:border-teal-300 transition-colors">
                      <h4 className="font-semibold text-foreground">{project.name || project.title}</h4>
                      {project.type && (
                        <Badge variant="secondary" className="mt-1">{project.type}</Badge>
                      )}
                      {project.description && (
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                          {project.description}
                        </p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            {(Array.isArray(skills.technical_skills) && skills.technical_skills.length > 0) && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Code className="h-5 w-5 text-teal-600" />
                    Skills
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {skills.technical_skills.map((skill: any, i: number) => {
                      const skillName = typeof skill === 'string' ? skill : skill.name;
                      const isVerified = verifiedSkills?.[skillName]?.status === 'verified';
                      return (
                        <Badge
                          key={i}
                          variant={isVerified ? "default" : "secondary"}
                          className={isVerified ? "bg-teal-600 hover:bg-teal-700" : ""}
                        >
                          {isVerified && <CheckCircle2 className="h-3 w-3 mr-1" />}
                          {skillName}
                        </Badge>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {Array.isArray(certifications.list) && certifications.list.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-teal-600" />
                    Certifications
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {certifications.list.map((cert: any, i: number) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-teal-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-sm">{cert.name || cert}</p>
                        {cert.issuer && <p className="text-xs text-muted-foreground">{cert.issuer}</p>}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {Array.isArray(education.degrees) && education.degrees.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-teal-600" />
                    Education
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {education.degrees.map((edu: any, i: number) => (
                    <div key={i}>
                      <p className="font-medium text-sm">{edu.degree}</p>
                      <p className="text-sm text-teal-600">{edu.institution}</p>
                      {edu.year && <p className="text-xs text-muted-foreground">{edu.year}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <div className="mt-8 text-center">
          <Separator className="mb-6" />
          <p className="text-muted-foreground mb-4">
            Built with Daleel.ai - The AI-powered talent platform for AEC professionals
          </p>
          <Button onClick={() => window.location.href = '/'} data-testid="button-create-profile">
            Create Your Career Digital Twin
          </Button>
        </div>
      </main>
    </div>
  );
}
