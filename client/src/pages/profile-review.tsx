import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Loader2, CheckCircle2, FileText, ArrowRight, Briefcase,
  GraduationCap, Wrench, Edit3, Brain, Sparkles, Target, Shield
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function ProfileReview() {
  const params = useParams<{ candidateId: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const searchParams = new URLSearchParams(window.location.search);
  const jobPostingId = searchParams.get("job");

  const { data: profileData, isLoading } = useQuery<any>({
    queryKey: ["/api/public/profile", params.candidateId],
    queryFn: async () => {
      const res = await fetch(`/api/public/profile/${params.candidateId}`);
      if (!res.ok) throw new Error("Failed to fetch profile");
      return res.json();
    },
    enabled: !!params.candidateId,
    refetchInterval: (query) => {
      const d = query.state.data;
      if (!d || d.status === "pending") return 3000;
      return false;
    },
  });

  const profile = profileData?.profile;

  const [editMode, setEditMode] = useState(false);
  const [editedSkills, setEditedSkills] = useState<string[]>([]);
  const [editedTools, setEditedTools] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [newTool, setNewTool] = useState("");

  useEffect(() => {
    if (profile) {
      const skills = Array.isArray(profile.skills_json)
        ? profile.skills_json.map((s: any) => typeof s === "string" ? s : (s.name || s.skill || JSON.stringify(s)))
        : profile.skills_json ? Object.keys(profile.skills_json) : [];
      setEditedSkills(skills);

      const tools = Array.isArray(profile.tools_json)
        ? profile.tools_json.map((t: any) => typeof t === "string" ? t : (t.name || JSON.stringify(t)))
        : profile.tools_json ? Object.keys(profile.tools_json) : [];
      setEditedTools(tools);
    }
  }, [profile]);

  const addSkill = () => {
    if (newSkill.trim() && !editedSkills.includes(newSkill.trim())) {
      setEditedSkills([...editedSkills, newSkill.trim()]);
      setNewSkill("");
    }
  };

  const removeSkill = (skill: string) => {
    setEditedSkills(editedSkills.filter(s => s !== skill));
  };

  const addTool = () => {
    if (newTool.trim() && !editedTools.includes(newTool.trim())) {
      setEditedTools([...editedTools, newTool.trim()]);
      setNewTool("");
    }
  };

  const removeTool = (tool: string) => {
    setEditedTools(editedTools.filter(t => t !== tool));
  };

  const isSelfDirected = !jobPostingId;
  const [skillsGenerated, setSkillsGenerated] = useState(false);
  const [skillCoverage, setSkillCoverage] = useState<Record<string, number>>({});

  const generateSkillQuestionsMutation = useMutation({
    mutationFn: async () => {
      await fetch(`/api/public/profile/${params.candidateId}/skills`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skills: editedSkills, tools: editedTools }),
      });
      const res = await fetch(`/api/assessment/generate-skill-questions/${params.candidateId}`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: (data) => {
      setSkillsGenerated(true);
      setSkillCoverage(data.skill_coverage || {});
      toast({ title: "Skill verification ready!", description: `${data.count} questions generated across your skills.` });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const handleContinue = () => {
    const assessmentUrl = `/assessment/${params.candidateId}${jobPostingId ? `?job=${jobPostingId}` : ""}`;
    setLocation(assessmentUrl);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center">
        <div className="max-w-2xl w-full mx-auto px-4 space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!profile) {
    const isPending = !profileData || profileData.status === "pending";
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card className="max-w-md border-0 shadow-xl">
            <CardContent className="p-8 text-center">
              {isPending ? (
                <>
                  <Loader2 className="w-10 h-10 text-teal-600 animate-spin mx-auto mb-4" />
                  <h2 className="text-lg font-semibold text-slate-800 mb-2">Analyzing Your CV</h2>
                  <p className="text-slate-500">We're extracting your skills, experience, and education. This usually takes just a few seconds...</p>
                </>
              ) : (
                <>
                  <FileText className="w-10 h-10 text-slate-400 mx-auto mb-4" />
                  <h2 className="text-lg font-semibold text-slate-800 mb-2">Profile Not Found</h2>
                  <p className="text-slate-500">We couldn't find your profile. Please try uploading your CV again.</p>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const education = profile.education_json;
  const experience = profile.experience_json;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <motion.div initial="hidden" animate="visible" variants={fadeUp}>
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
              className="w-16 h-16 bg-gradient-to-br from-teal-500 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-teal-500/25"
            >
              <CheckCircle2 className="w-8 h-8 text-white" />
            </motion.div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">CV Parsed Successfully</h1>
            <p className="text-slate-500 mt-2">Review and edit your profile before taking the assessment</p>
          </div>

          <Card className="border-0 shadow-xl mb-6">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5 text-teal-600" /> Your Profile
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-slate-400 hover:text-teal-600"
                  onClick={() => setEditMode(!editMode)}
                >
                  <Edit3 className="w-4 h-4 mr-1" /> {editMode ? "Done Editing" : "Edit"}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {profile.years_experience != null && (
                <div className="bg-slate-50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Briefcase className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Experience</span>
                  </div>
                  <p className="text-lg font-semibold text-slate-900">{profile.years_experience} years</p>
                  {profile.last_position && (
                    <p className="text-sm text-slate-500 mt-1">{profile.last_position} {profile.last_employer ? `at ${profile.last_employer}` : ""}</p>
                  )}
                </div>
              )}

              {education && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <GraduationCap className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Education</span>
                  </div>
                  {Array.isArray(education) ? (
                    <div className="space-y-2">
                      {education.map((edu: any, i: number) => (
                        <div key={i} className="bg-slate-50 rounded-lg p-3">
                          <p className="font-medium text-slate-800 text-sm">
                            {typeof edu === "string" ? edu : (edu.degree || edu.title || JSON.stringify(edu))}
                          </p>
                          {edu.institution && <p className="text-xs text-slate-400">{edu.institution}</p>}
                        </div>
                      ))}
                    </div>
                  ) : typeof education === "object" ? (
                    <div className="bg-slate-50 rounded-lg p-3">
                      {Object.entries(education).map(([k, v]) => (
                        <div key={k} className="flex justify-between text-sm py-1">
                          <span className="text-slate-400 capitalize">{k.replace(/_/g, " ")}</span>
                          <span className="text-slate-700 font-medium">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600 text-sm">{String(education)}</p>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Wrench className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Skills</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {editedSkills.map((skill, i) => (
                    <Badge
                      key={i}
                      className={`bg-teal-50 text-teal-700 border-0 font-medium ${editMode ? "cursor-pointer hover:bg-red-50 hover:text-red-600" : ""}`}
                      onClick={editMode ? () => removeSkill(skill) : undefined}
                    >
                      {skill} {editMode && "×"}
                    </Badge>
                  ))}
                  {editedSkills.length === 0 && <p className="text-sm text-slate-400">No skills detected</p>}
                </div>
                {editMode && (
                  <div className="flex gap-2 mt-3">
                    <Input
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      placeholder="Add a skill"
                      className="h-9 rounded-lg text-sm"
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                    />
                    <Button size="sm" variant="outline" onClick={addSkill} className="text-xs">Add</Button>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Wrench className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Tools & Technologies</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {editedTools.map((tool, i) => (
                    <Badge
                      key={i}
                      className={`bg-purple-50 text-purple-700 border-0 font-medium ${editMode ? "cursor-pointer hover:bg-red-50 hover:text-red-600" : ""}`}
                      onClick={editMode ? () => removeTool(tool) : undefined}
                    >
                      {tool} {editMode && "×"}
                    </Badge>
                  ))}
                  {editedTools.length === 0 && <p className="text-sm text-slate-400">No tools detected</p>}
                </div>
                {editMode && (
                  <div className="flex gap-2 mt-3">
                    <Input
                      value={newTool}
                      onChange={(e) => setNewTool(e.target.value)}
                      placeholder="Add a tool"
                      className="h-9 rounded-lg text-sm"
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTool())}
                    />
                    <Button size="sm" variant="outline" onClick={addTool} className="text-xs">Add</Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {isSelfDirected && !skillsGenerated && (
            <Card className="border-0 shadow-xl bg-gradient-to-br from-violet-50 to-indigo-50 mb-6">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-2xl flex items-center justify-center shrink-0">
                    <Target className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-slate-900 mb-1">Skill Verification Assessment</h3>
                    <p className="text-sm text-slate-500 mb-3">
                      We'll create a personalized assessment based on the skills detected from your CV. This benchmarks your proficiency across each skill area.
                    </p>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {editedSkills.slice(0, 8).map((skill, i) => (
                        <Badge key={i} className="bg-violet-100 text-violet-700 border-0 text-xs">
                          <Shield className="w-3 h-3 mr-1" />
                          {skill}
                        </Badge>
                      ))}
                      {editedSkills.length > 8 && (
                        <Badge className="bg-slate-100 text-slate-500 border-0 text-xs">+{editedSkills.length - 8} more</Badge>
                      )}
                    </div>
                    <Button
                      className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 shadow-lg shadow-violet-500/20"
                      onClick={() => generateSkillQuestionsMutation.mutate()}
                      disabled={generateSkillQuestionsMutation.isPending}
                    >
                      {generateSkillQuestionsMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Generating Your Assessment...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          Generate Skill Verification
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {isSelfDirected && skillsGenerated && (
            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-50 to-teal-50 mb-6">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                  <h3 className="font-bold text-slate-900">Assessment Ready!</h3>
                </div>
                <p className="text-sm text-slate-500 mb-4">
                  Your personalized skill verification covers {Object.keys(skillCoverage).length} skill areas.
                </p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {Object.entries(skillCoverage).map(([skill, count]) => (
                    <Badge key={skill} className="bg-emerald-100 text-emerald-700 border-0 text-xs">
                      {skill} ({count}q)
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Button
            className={`w-full py-6 text-lg rounded-xl shadow-lg hover:-translate-y-0.5 transition-all ${
              isSelfDirected
                ? "bg-gradient-to-r from-violet-600 to-indigo-600 shadow-violet-500/25"
                : "bg-gradient-to-r from-purple-600 to-violet-600 shadow-purple-500/25"
            }`}
            onClick={handleContinue}
            disabled={isSelfDirected && !skillsGenerated}
          >
            <Brain className="w-5 h-5 mr-2" />
            {isSelfDirected ? "Start Skill Verification" : "Continue to Assessment"}
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
