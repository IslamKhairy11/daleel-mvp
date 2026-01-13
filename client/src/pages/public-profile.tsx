import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  User, MapPin, Briefcase, Award, Code, Building, 
  CheckCircle2, Loader2, Calendar, GraduationCap,
  Linkedin, Github, ArrowRight, Sparkles, Target, Users, Zap
} from "lucide-react";
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, 
  PolarRadiusAxis, ResponsiveContainer 
} from "recharts";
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
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-teal-400 mx-auto mb-4" />
          <p className="text-slate-300">Loading Career Digital Twin...</p>
        </div>
      </div>
    );
  }

  if (error || !profileData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 flex items-center justify-center">
        <Card className="max-w-md w-full mx-4 bg-slate-800/50 border-slate-700 backdrop-blur-lg">
          <CardContent className="pt-8 text-center">
            <div className="w-20 h-20 rounded-full bg-slate-700 flex items-center justify-center mx-auto mb-6">
              <User className="h-10 w-10 text-slate-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Profile Not Found</h2>
            <p className="text-slate-400 mb-6">
              This Career Digital Twin doesn't exist or is not publicly available.
            </p>
            <Button 
              className="bg-teal-600 hover:bg-teal-500 text-white" 
              onClick={() => window.location.href = '/'}
              data-testid="button-go-home"
            >
              Create Your Own Digital Twin
              <ArrowRight className="ml-2 h-4 w-4" />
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
  
  const technicalSkills = rawSkills.technical_skills 
    ? (Array.isArray(rawSkills.technical_skills) 
        ? rawSkills.technical_skills 
        : Object.values(rawSkills.technical_skills).flat())
    : [];
  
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
  
  const degrees = Array.isArray(twin.education) 
    ? twin.education.map((edu: any) => ({
        degree: edu.degree,
        institution: edu.institution,
        field: edu.field_of_study,
        year: edu.graduation_date,
      }))
    : [];
  
  const certifications = Array.isArray(twin.certifications) ? twin.certifications : [];
  
  const projectList = Array.isArray(twin.projects) 
    ? twin.projects.map((proj: any) => ({
        name: proj.project_name || proj.name,
        description: proj.key_achievements?.join(', ') || proj.description || '',
        role: proj.role || '',
        tools: proj.tools_used || [],
      }))
    : [];

  const fullName = profile?.fullName || personalInfo.full_name || 'AEC Professional';
  const initials = fullName.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase();
  const yearsExp = professionalSummary.years_experience || professionalSummary.years_of_experience || 0;
  const verifiedCount = Object.values(verifiedSkills || {}).filter((s: any) => s.status === 'verified').length;

  const countSkillsByCategory = (keywords: string[]) => {
    return technicalSkills.filter((s: any) => {
      const skillName = typeof s === 'string' ? s : s.name;
      return keywords.some(k => skillName?.toLowerCase().includes(k.toLowerCase()));
    }).length;
  };

  const bimCount = countSkillsByCategory(['revit', 'autocad', 'navisworks', 'bim', 'dynamo', 'archicad']);
  const designCount = countSkillsByCategory(['design', 'sketch', 'rhino', '3ds', 'photoshop', 'illustrator', 'indesign']);
  const analysisCount = countSkillsByCategory(['etabs', 'sap', 'robot', 'analysis', 'staad', 'tekla', 'safe']);
  
  const hasRealData = technicalSkills.length > 0 || workHistory.length > 0 || projectList.length > 0;
  
  const skillCategories = hasRealData ? [
    { skill: 'BIM Tools', value: Math.min(bimCount * 25, 100), count: bimCount },
    { skill: 'Design', value: Math.min(designCount * 25, 100), count: designCount },
    { skill: 'Analysis', value: Math.min(analysisCount * 25, 100), count: analysisCount },
    { skill: 'Projects', value: Math.min(projectList.length * 20, 100), count: projectList.length },
    { skill: 'Experience', value: Math.min(workHistory.length * 20, 100), count: workHistory.length },
    { skill: 'Verified', value: verifiedCount > 0 ? Math.min(verifiedCount * 30, 100) : 0, count: verifiedCount },
  ] : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900">
      <header className="bg-slate-900/80 backdrop-blur-lg border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <img src={logoPath} alt="Daleel.ai" className="h-8 invert opacity-90" />
          </a>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-400 hidden sm:block">AI-Powered Talent Platform for AEC</span>
            <Button 
              className="bg-teal-600 hover:bg-teal-500 text-white" 
              size="sm"
              onClick={() => window.location.href = '/'}
              data-testid="button-join-daleel"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              Create Yours
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-6">
            <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-lg overflow-hidden">
              <div className="h-28 bg-gradient-to-r from-teal-600 via-teal-500 to-cyan-500 relative">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjIwIiBjeT0iMjAiIHI9IjIiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4xKSIvPjwvZz48L3N2Zz4=')] opacity-30" />
              </div>
              <CardContent className="relative -mt-14 text-center pb-6">
                <Avatar className="h-28 w-28 border-4 border-slate-800 shadow-2xl mx-auto ring-4 ring-teal-500/30">
                  <AvatarImage src={profile?.avatar} alt={fullName} />
                  <AvatarFallback className="text-3xl bg-gradient-to-br from-teal-500 to-cyan-500 text-white font-bold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <h1 className="text-2xl font-bold text-white mt-4" data-testid="text-profile-name">
                  {fullName}
                </h1>
                <p className="text-teal-400 font-medium mt-1" data-testid="text-profile-title">
                  {professionalSummary.title || professionalSummary.discipline || 'AEC Professional'}
                </p>
                
                <div className="flex flex-wrap justify-center gap-3 mt-4 text-sm">
                  {(profile?.location || personalInfo.location) && (
                    <div className="flex items-center gap-1 text-slate-400 bg-slate-700/50 px-3 py-1 rounded-full">
                      <MapPin className="h-3 w-3 text-teal-400" />
                      <span data-testid="text-profile-location">{profile?.location || personalInfo.location}</span>
                    </div>
                  )}
                  {yearsExp > 0 && (
                    <div className="flex items-center gap-1 text-slate-400 bg-slate-700/50 px-3 py-1 rounded-full">
                      <Briefcase className="h-3 w-3 text-teal-400" />
                      <span>{yearsExp}+ years</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-700">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-white">{technicalSkills.length}</p>
                    <p className="text-xs text-slate-400">Skills</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-teal-400">{verifiedCount}</p>
                    <p className="text-xs text-slate-400">Verified</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-white">{projectList.length}</p>
                    <p className="text-xs text-slate-400">Projects</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {hasRealData && skillCategories.length > 0 && (
              <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-lg">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-white text-lg">
                    <Target className="h-5 w-5 text-teal-400" />
                    Profile Overview
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={skillCategories} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
                        <PolarGrid stroke="#475569" />
                        <PolarAngleAxis 
                          dataKey="skill" 
                          tick={{ fill: '#94a3b8', fontSize: 11 }}
                        />
                        <PolarRadiusAxis 
                          angle={30} 
                          domain={[0, 100]} 
                          tick={{ fill: '#64748b', fontSize: 10 }}
                          tickCount={5}
                        />
                        <Radar
                          name="Profile"
                          dataKey="value"
                          stroke="#14b8a6"
                          fill="#14b8a6"
                          fillOpacity={0.3}
                          strokeWidth={2}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-xs text-slate-500 text-center mt-2">
                    Profile completeness based on skills, projects & experience
                  </p>
                </CardContent>
              </Card>
            )}

            {technicalSkills.length > 0 && (
              <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-lg">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-white text-lg">
                    <Code className="h-5 w-5 text-teal-400" />
                    Technical Skills
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {technicalSkills.slice(0, 15).map((skill: any, i: number) => {
                      const skillName = typeof skill === 'string' ? skill : skill.name;
                      const isVerified = verifiedSkills?.[skillName]?.status === 'verified';
                      return (
                        <Badge
                          key={i}
                          variant="secondary"
                          className={`${isVerified 
                            ? "bg-teal-600/20 text-teal-300 border border-teal-500/30 hover:bg-teal-600/30" 
                            : "bg-slate-700/50 text-slate-300 border border-slate-600 hover:bg-slate-700"
                          } transition-colors`}
                        >
                          {isVerified && <CheckCircle2 className="h-3 w-3 mr-1 text-teal-400" />}
                          {skillName}
                        </Badge>
                      );
                    })}
                    {technicalSkills.length > 15 && (
                      <Badge variant="secondary" className="bg-slate-700/50 text-slate-400">
                        +{technicalSkills.length - 15} more
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="lg:col-span-2 space-y-6">
            {professionalSummary.summary && (
              <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <User className="h-5 w-5 text-teal-400" />
                    About
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-300 leading-relaxed" data-testid="text-profile-summary">
                    {professionalSummary.summary}
                  </p>
                </CardContent>
              </Card>
            )}

            {workHistory.length > 0 && (
              <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Briefcase className="h-5 w-5 text-teal-400" />
                    Experience
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {workHistory.map((job: any, i: number) => (
                    <div key={i} className="relative pl-6 pb-6 last:pb-0 border-l-2 border-teal-600/30 last:border-transparent">
                      <div className="absolute left-[-9px] top-0 w-4 h-4 rounded-full bg-teal-600 border-4 border-slate-800" />
                      <h4 className="font-semibold text-white text-lg">{job.title}</h4>
                      <p className="text-teal-400 font-medium">{job.company}</p>
                      {job.duration && (
                        <p className="text-sm text-slate-400 mt-1 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {job.duration}
                        </p>
                      )}
                      {job.description && (
                        <p className="text-sm text-slate-400 mt-3 leading-relaxed">{job.description}</p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {projectList.length > 0 && (
              <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Building className="h-5 w-5 text-teal-400" />
                    Notable Projects
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {projectList.map((project: any, i: number) => (
                      <div 
                        key={i} 
                        className="p-4 bg-slate-700/30 rounded-xl border border-slate-600/50 hover:border-teal-500/50 transition-all hover:bg-slate-700/50 group"
                      >
                        <h4 className="font-semibold text-white group-hover:text-teal-300 transition-colors">
                          {project.name}
                        </h4>
                        {project.role && (
                          <Badge variant="secondary" className="mt-2 bg-teal-600/20 text-teal-300 border-0">
                            {project.role}
                          </Badge>
                        )}
                        {project.description && (
                          <p className="text-sm text-slate-400 mt-2 line-clamp-2">
                            {project.description}
                          </p>
                        )}
                        {project.tools && project.tools.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {project.tools.slice(0, 3).map((tool: string, j: number) => (
                              <span key={j} className="text-xs px-2 py-0.5 bg-slate-600/50 text-slate-300 rounded">
                                {tool}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid sm:grid-cols-2 gap-6">
              {certifications.length > 0 && (
                <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-lg">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-white text-lg">
                      <Award className="h-5 w-5 text-teal-400" />
                      Certifications
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {certifications.map((cert: any, i: number) => (
                      <div key={i} className="flex items-start gap-3 p-3 bg-slate-700/30 rounded-lg">
                        <div className="w-8 h-8 rounded-lg bg-teal-600/20 flex items-center justify-center flex-shrink-0">
                          <CheckCircle2 className="h-4 w-4 text-teal-400" />
                        </div>
                        <div>
                          <p className="font-medium text-white text-sm">{cert.name || cert}</p>
                          {cert.year && <p className="text-xs text-slate-400">{cert.year}</p>}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {degrees.length > 0 && (
                <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-lg">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-white text-lg">
                      <GraduationCap className="h-5 w-5 text-teal-400" />
                      Education
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {degrees.map((edu: any, i: number) => (
                      <div key={i} className="p-3 bg-slate-700/30 rounded-lg">
                        <p className="font-medium text-white text-sm">{edu.degree}</p>
                        <p className="text-sm text-teal-400">{edu.institution}</p>
                        {edu.year && <p className="text-xs text-slate-400 mt-1">{edu.year}</p>}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>

        <div className="mt-16 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-teal-600/20 via-cyan-500/20 to-teal-600/20 rounded-2xl blur-3xl" />
          <Card className="relative bg-gradient-to-br from-slate-800/80 to-slate-800/50 border-slate-700 backdrop-blur-lg overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl -mr-32 -mt-32" />
            <CardContent className="py-12 text-center relative">
              <div className="flex justify-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-xl bg-teal-600/20 flex items-center justify-center">
                  <Zap className="h-6 w-6 text-teal-400" />
                </div>
                <div className="w-12 h-12 rounded-xl bg-cyan-600/20 flex items-center justify-center">
                  <Target className="h-6 w-6 text-cyan-400" />
                </div>
                <div className="w-12 h-12 rounded-xl bg-teal-600/20 flex items-center justify-center">
                  <Users className="h-6 w-6 text-teal-400" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">
                Build Your Career Digital Twin
              </h3>
              <p className="text-slate-400 mb-6 max-w-lg mx-auto">
                Join thousands of AEC professionals showcasing their verified skills and 
                getting matched with top employers in the MENA region.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Button 
                  size="lg"
                  className="bg-teal-600 hover:bg-teal-500 text-white shadow-lg shadow-teal-600/20"
                  onClick={() => window.location.href = '/'}
                  data-testid="button-create-profile"
                >
                  <Sparkles className="mr-2 h-5 w-5" />
                  Create Your Digital Twin
                </Button>
                <Button 
                  size="lg"
                  variant="outline"
                  className="border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
                  onClick={() => window.location.href = '/'}
                >
                  Learn More
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <footer className="mt-12 text-center pb-8">
          <Separator className="bg-slate-700 mb-8" />
          <div className="flex items-center justify-center gap-2 mb-4">
            <img src={logoPath} alt="Daleel.ai" className="h-6 invert opacity-70" />
          </div>
          <p className="text-sm text-slate-500">
            The AI-powered talent platform for Architecture, Engineering & Construction
          </p>
        </footer>
      </main>
    </div>
  );
}
