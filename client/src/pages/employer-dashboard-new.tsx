import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest, queryClient, clearToken } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Users, FileCheck, BarChart3, Plus, Zap, LogOut, Loader2,
  Briefcase, Link2, Copy, Check, ExternalLink, Sparkles, Target, Brain,
  ArrowUpDown, ArrowUp, ArrowDown, UserPlus, Shield, Mail, Trash2, Settings,
  Layers, ChevronRight, ChevronDown, MapPin, Building2, Calendar, Filter, CheckCircle2,
  ClipboardCopy, Eye, Download
} from "lucide-react";

const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.05, duration: 0.4, ease: "easeOut" },
  }),
};

type SortField = "name" | "technical_score" | "final_score" | "behavioral_alignment" | "years_experience";
type SortDir = "asc" | "desc";

function JobApplicantsPanel({ jobId, jobTitle }: { jobId: string; jobTitle: string }) {
  const [, setLocation] = useLocation();
  const { data: applicants, isLoading } = useQuery<any[]>({
    queryKey: ["/api/jobs", jobId, "candidates"],
  });

  return (
    <div className="border-t border-slate-100 px-6 pb-6">
      <div className="flex items-center justify-between py-4">
        <h4 className="text-sm font-semibold text-slate-700">
          Applicants for {jobTitle}
        </h4>
        <Badge variant="secondary" className="text-xs">{applicants?.length || 0} total</Badge>
      </div>
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
        </div>
      ) : !applicants?.length ? (
        <div className="text-center py-8 bg-slate-50 rounded-xl">
          <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-400">No applicants yet</p>
          <p className="text-xs text-slate-400 mt-1">Share the assessment link to start receiving applications</p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-100 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="text-xs font-semibold">Name</TableHead>
                <TableHead className="text-xs font-semibold">Email</TableHead>
                <TableHead className="text-xs font-semibold text-center">Assessment</TableHead>
                <TableHead className="text-xs font-semibold text-center">Score</TableHead>
                <TableHead className="text-xs font-semibold text-center">CV Status</TableHead>
                <TableHead className="text-xs font-semibold text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {applicants.map((c: any) => {
                const score = c.final_potential_score ? Number(c.final_potential_score) : null;
                const hasAssessment = (c.completed_assessments || 0) > 0;
                return (
                  <TableRow key={c.id} className="hover:bg-slate-50/50">
                    <TableCell className="font-medium text-sm">{c.name}</TableCell>
                    <TableCell className="text-sm text-slate-500">{c.email}</TableCell>
                    <TableCell className="text-center">
                      {hasAssessment ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-0 text-xs">Completed</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">Pending</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {score !== null ? (
                        <span className={`font-bold text-sm ${score >= 70 ? "text-emerald-600" : score >= 40 ? "text-amber-600" : "text-red-500"}`}>
                          {score.toFixed(0)}%
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {c.parsed_status === "parsed" ? (
                        <Badge className="bg-blue-50 text-blue-700 border-0 text-xs">Parsed</Badge>
                      ) : c.parsed_status === "parsing" ? (
                        <Badge className="bg-amber-50 text-amber-700 border-0 text-xs">Processing</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">Pending</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        onClick={() => {
                          const token = localStorage.getItem("daleel_token");
                          fetch(`/api/candidates/${c.id}/cv/download`, {
                            headers: { Authorization: `Bearer ${token}` },
                          }).then(res => {
                            if (!res.ok) return;
                            res.blob().then(blob => {
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.href = url;
                              a.download = `${c.name}_CV.pdf`;
                              a.click();
                              URL.revokeObjectURL(url);
                            });
                          });
                        }}
                      >
                        <Download className="w-3 h-3 mr-1" /> CV
                      </Button>
                      {hasAssessment && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs text-teal-600 hover:text-teal-700 hover:bg-teal-50"
                          onClick={() => setLocation(`/results/${c.id}`)}
                        >
                          <Eye className="w-3 h-3 mr-1" /> View Results
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

export default function EmployerDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [jobDialogOpen, setJobDialogOpen] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formFile, setFormFile] = useState<File | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobSkills, setJobSkills] = useState("");
  const [jobExperienceMin, setJobExperienceMin] = useState(0);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiMode, setAiMode] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("section_head");
  const [inviteJobIds, setInviteJobIds] = useState<string[]>([]);
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [campaignDialogOpen, setCampaignDialogOpen] = useState(false);
  const [campaignName, setCampaignName] = useState("");
  const [campaignProject, setCampaignProject] = useState("");
  const [campaignLocation, setCampaignLocation] = useState("");
  const [campaignBU, setCampaignBU] = useState("");
  const [campaignDeadline, setCampaignDeadline] = useState("");
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [generatingJobId, setGeneratingJobId] = useState<string | null>(null);

  const { data: candidates, isLoading } = useQuery<any[]>({
    queryKey: ["/api/candidates"],
  });

  const { data: jobs, isLoading: jobsLoading } = useQuery<any[]>({
    queryKey: ["/api/jobs"],
  });

  const { data: teamMembers, isLoading: teamLoading } = useQuery<any[]>({
    queryKey: ["/api/team/members"],
  });

  const { data: invitations } = useQuery<any[]>({
    queryKey: ["/api/team/invitations"],
  });

  const { data: campaigns, isLoading: campaignsLoading } = useQuery<any[]>({
    queryKey: ["/api/campaigns"],
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("name", formName);
      fd.append("email", formEmail);
      if (formFile) fd.append("cv_file", formFile);
      const token = localStorage.getItem("daleel_token");
      const res = await fetch("/api/candidates", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/candidates"] });
      toast({ title: "Candidate added" });
      setDialogOpen(false);
      setFormName(""); setFormEmail(""); setFormFile(null);
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const createJobMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/jobs", {
        title: jobTitle,
        description: jobDesc,
        skills_required: jobSkills.split(",").map((s: string) => s.trim()).filter(Boolean),
        experience_min: jobExperienceMin,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({ title: "Job posting created" });
      setJobDialogOpen(false);
      setJobTitle(""); setJobDesc(""); setJobSkills(""); setAiPrompt(""); setAiMode(false); setJobExperienceMin(0);
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const aiRecommendMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/jobs/ai-recommend", { prompt: aiPrompt });
      return res.json();
    },
    onSuccess: (data) => {
      setJobTitle(data.title || "");
      setJobDesc(data.description || "");
      setJobSkills((data.skills_required || []).join(", "));
      setJobExperienceMin(data.experience_min || 0);
      setAiMode(false);
      toast({ title: "AI recommendations applied! Review and adjust before creating." });
    },
    onError: (e: Error) => {
      toast({ title: "AI generation failed", description: e.message, variant: "destructive" });
    },
  });

  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareInvite, setShareInvite] = useState<any>(null);
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null);

  const getInviteLink = (inv: any) => `${window.location.origin}/join/${inv.token}`;

  const shareViaWhatsApp = (inv: any) => {
    const link = getInviteLink(inv);
    const text = `Hi ${inv.name}, you've been invited to join our team on Daleel.ai! Accept your invitation here: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const shareViaGmail = (inv: any) => {
    const link = getInviteLink(inv);
    const subject = encodeURIComponent(`You're invited to join us on Daleel.ai`);
    const body = encodeURIComponent(`Hi ${inv.name},\n\nYou've been invited to join our team on Daleel.ai as a ${inv.role?.replace(/_/g, " ")}.\n\nAccept your invitation here:\n${link}\n\nThis invitation expires in 7 days.`);
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${inv.email}&su=${subject}&body=${body}`, "_blank");
  };

  const shareViaOutlook = (inv: any) => {
    const link = getInviteLink(inv);
    const subject = encodeURIComponent(`You're invited to join us on Daleel.ai`);
    const body = encodeURIComponent(`Hi ${inv.name},\n\nYou've been invited to join our team on Daleel.ai as a ${inv.role?.replace(/_/g, " ")}.\n\nAccept your invitation here:\n${link}\n\nThis invitation expires in 7 days.`);
    window.open(`https://outlook.live.com/mail/0/deeplink/compose?to=${inv.email}&subject=${subject}&body=${body}`, "_blank");
  };

  const shareViaMailto = (inv: any) => {
    const link = getInviteLink(inv);
    const subject = encodeURIComponent(`You're invited to join us on Daleel.ai`);
    const body = encodeURIComponent(`Hi ${inv.name},\n\nYou've been invited to join our team on Daleel.ai as a ${inv.role?.replace(/_/g, " ")}.\n\nAccept your invitation here:\n${link}\n\nThis invitation expires in 7 days.`);
    window.location.href = `mailto:${inv.email}?subject=${subject}&body=${body}`;
  };

  const copyInviteLink = (inv: any) => {
    const link = getInviteLink(inv);
    navigator.clipboard.writeText(link);
    setCopiedInviteId(inv.id);
    toast({ title: "Link copied to clipboard!" });
    setTimeout(() => setCopiedInviteId(null), 2000);
  };

  const inviteMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/team/invite", {
        email: inviteEmail,
        name: inviteName,
        role: inviteRole,
        job_posting_ids: inviteJobIds,
      });
      return res.json();
    },
    onSuccess: async (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/team/invitations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/team/members"] });

      const fullLink = `${window.location.origin}${data.invite_link}`;

      try {
        const token = localStorage.getItem("daleel_token");
        const emailRes = await fetch("/api/email/send-invite", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
          body: JSON.stringify({ invitationId: data.id }),
        });
        if (emailRes.ok) {
          toast({ title: "Invitation email sent!", description: `A professional email was sent to ${data.email}.` });
        } else {
          navigator.clipboard.writeText(fullLink);
          toast({ title: "Invitation created!", description: "Link copied to clipboard. Use the share buttons to send it." });
        }
      } catch {
        navigator.clipboard.writeText(fullLink);
        toast({ title: "Invitation created!", description: "Link copied to clipboard. Use the share buttons to send it." });
      }

      setInviteDialogOpen(false);
      setInviteName(""); setInviteEmail(""); setInviteRole("section_head"); setInviteJobIds([]);
    },
    onError: (e: Error) => {
      toast({ title: "Failed to invite", description: e.message, variant: "destructive" });
    },
  });

  const removeInviteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/team/invitations/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/team/invitations"] });
      toast({ title: "Invitation revoked" });
    },
  });

  const [resendingId, setResendingId] = useState<string | null>(null);
  const resendEmailToInvitee = async (inv: any) => {
    setResendingId(inv.id);
    try {
      const token = localStorage.getItem("daleel_token");
      const emailRes = await fetch("/api/email/send-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ invitationId: inv.id }),
      });
      if (emailRes.ok) {
        toast({ title: "Email sent!", description: `Invitation email resent to ${inv.email}.` });
      } else {
        toast({ title: "Email failed", description: "Could not send email. Try sharing the link instead.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Email failed", description: "Could not send email. Try sharing the link instead.", variant: "destructive" });
    }
    setResendingId(null);
  };

  const removeMemberMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/team/members/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/team/members"] });
      toast({ title: "Team member removed" });
    },
  });

  const createLinkMutation = useMutation({
    mutationFn: async (jobId: string) => {
      const res = await apiRequest("POST", `/api/jobs/${jobId}/referral-link`, {
        max_uses: 0,
        expires_in_days: 30,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      const link = `${window.location.origin}/refer/${data.slug || data.token}`;
      navigator.clipboard.writeText(link);
      setCopiedLink(data.slug || data.token);
      toast({ title: "Referral link created and copied!" });
      setTimeout(() => setCopiedLink(null), 3000);
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const createCampaignMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/campaigns", {
        name: campaignName,
        project_name: campaignProject || undefined,
        location: campaignLocation || undefined,
        business_unit: campaignBU || undefined,
        deadline: campaignDeadline || undefined,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      toast({ title: "Campaign created" });
      setCampaignDialogOpen(false);
      setCampaignName(""); setCampaignProject(""); setCampaignLocation(""); setCampaignBU(""); setCampaignDeadline("");
      setLocation(`/employer/campaigns/${data.id}`);
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const generateQuestionsMutation = useMutation({
    mutationFn: async ({ jobId, regenerate }: { jobId: string; regenerate?: boolean }) => {
      setGeneratingJobId(jobId);
      const url = regenerate
        ? `/api/jobs/${jobId}/generate-questions?regenerate=true`
        : `/api/jobs/${jobId}/generate-questions`;
      const res = await apiRequest("POST", url);
      return res.json();
    },
    onSuccess: (data) => {
      setGeneratingJobId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      if (data.already_exists) {
        toast({ title: `${data.generated} questions already exist for this role` });
      } else {
        toast({ title: `Generated ${data.generated} assessment questions` });
      }
    },
    onError: (e: Error) => {
      setGeneratingJobId(null);
      toast({ title: "Error generating questions", description: e.message, variant: "destructive" });
    },
  });

  const scoreMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/candidates/${id}/score`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/candidates"] });
      toast({ title: "AI scoring complete" });
    },
    onError: (e: Error) => {
      toast({ title: "Scoring failed", description: e.message, variant: "destructive" });
    },
  });

  const deleteCandidateMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/candidates/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/candidates"] });
      toast({ title: "Candidate deleted" });
    },
    onError: (e: Error) => {
      toast({ title: "Delete failed", description: e.message, variant: "destructive" });
    },
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const sortedCandidates = useMemo(() => {
    if (!candidates) return [];
    if (!sortField) return candidates;
    return [...candidates].sort((a, b) => {
      let aVal: any, bVal: any;
      if (sortField === "name") {
        aVal = a.name?.toLowerCase() || "";
        bVal = b.name?.toLowerCase() || "";
      } else if (sortField === "years_experience") {
        aVal = a.profile?.years_experience ?? -1;
        bVal = b.profile?.years_experience ?? -1;
      } else {
        aVal = a.scores?.[sortField] ?? -1;
        bVal = b.scores?.[sortField] ?? -1;
      }
      if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [candidates, sortField, sortDir]);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-40" />;
    return sortDir === "asc" ? <ArrowUp className="w-3 h-3 ml-1 text-teal-600" /> : <ArrowDown className="w-3 h-3 ml-1 text-teal-600" />;
  };

  const handleLogout = () => { clearToken(); window.location.href = "/login"; };

  const total = candidates?.length || 0;
  const parsed = candidates?.filter((c: any) => c.parsed_status === "parsed").length || 0;
  const scored = candidates?.filter((c: any) => c.scores?.final_score != null).length || 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="bg-white/80 backdrop-blur-xl border-b border-slate-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/">
            <span className="text-xl font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent cursor-pointer">Daleel.ai</span>
          </Link>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-slate-500 hover:text-slate-700">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.05 } } }}>
          <motion.div variants={fadeIn} custom={0} className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard</h1>
              <p className="text-slate-500 mt-1">Manage jobs, candidates, and assessments</p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="border-slate-200" onClick={() => setLocation("/employer/pool")}>
                <Users className="w-4 h-4 mr-2" /> Talent Pool
              </Button>
              <Button variant="outline" className="border-slate-200" onClick={() => setJobDialogOpen(true)}>
                <Briefcase className="w-4 h-4 mr-2" /> New Job
              </Button>
              <Button className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-lg shadow-teal-500/20" onClick={() => setDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" /> Add Candidate
              </Button>
            </div>
          </motion.div>

          <motion.div variants={fadeIn} custom={1} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: "Total Candidates", value: total, icon: Users, gradient: "from-blue-500 to-indigo-500" },
              { label: "CVs Parsed", value: parsed, icon: FileCheck, gradient: "from-emerald-500 to-teal-500" },
              { label: "AI Scored", value: scored, icon: BarChart3, gradient: "from-purple-500 to-violet-500" },
              { label: "Job Postings", value: jobs?.length || 0, icon: Briefcase, gradient: "from-orange-500 to-rose-500" },
            ].map((s, i) => (
              <motion.div key={s.label} variants={fadeIn} custom={i + 2}>
                <Card className="border-0 shadow-md hover:shadow-lg transition-shadow">
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className={`w-12 h-12 bg-gradient-to-br ${s.gradient} rounded-xl flex items-center justify-center shadow-lg`}>
                      <s.icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{s.label}</p>
                      <p className="text-2xl font-bold text-slate-900">{s.value}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        <Tabs defaultValue="campaigns" className="space-y-6">
          <TabsList className="bg-slate-100/50 p-1">
            <TabsTrigger value="campaigns" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">Campaigns</TabsTrigger>
            <TabsTrigger value="candidates" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">Candidates</TabsTrigger>
            <TabsTrigger value="jobs" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">Job Postings</TabsTrigger>
            <TabsTrigger value="team" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">Team</TabsTrigger>
          </TabsList>

          <TabsContent value="campaigns">
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Hiring Campaigns</CardTitle>
                  <Button size="sm" className="bg-gradient-to-r from-teal-600 to-emerald-600" onClick={() => setCampaignDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-1" /> New Campaign
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {campaignsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
                  </div>
                ) : !campaigns?.length ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Briefcase className="w-8 h-8 text-teal-400" />
                    </div>
                    <p className="text-slate-500 mb-1">No campaigns yet</p>
                    <p className="text-sm text-slate-400 mb-4">Create your first hiring campaign to manage enterprise-scale recruitment</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {campaigns.map((c: any) => (
                      <div
                        key={c.id}
                        className="p-4 rounded-xl bg-slate-50 hover:bg-slate-100 cursor-pointer transition-all group"
                        onClick={() => setLocation(`/employer/campaigns/${c.id}`)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-slate-900 group-hover:text-teal-700 transition-colors truncate">{c.name}</h3>
                              <Badge className={`text-[10px] shrink-0 ${c.status === "active" ? "bg-emerald-100 text-emerald-700" : c.status === "draft" ? "bg-slate-200 text-slate-600" : "bg-amber-100 text-amber-700"}`}>
                                {c.status}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-500">
                              {c.project_name && <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{c.project_name}</span>}
                              {c.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{c.location}</span>}
                              <span className="flex items-center gap-1"><Layers className="w-3 h-3" />{c.role_count || 0} roles</span>
                              <span className="flex items-center gap-1"><Users className="w-3 h-3" />{c.total_candidates || 0} candidates</span>
                              {c.shortlisted > 0 && <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-500" />{c.shortlisted} shortlisted</span>}
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-teal-500 transition-colors shrink-0 mt-1" />
                        </div>
                        {(c.total_candidates || 0) > 0 && (
                          <div className="mt-2 flex h-1.5 rounded-full overflow-hidden bg-slate-200">
                            {c.screened > 0 && <div className="bg-amber-400" style={{width: `${(c.screened / c.total_candidates) * 100}%`}} />}
                            {c.shortlisted > 0 && <div className="bg-emerald-500" style={{width: `${(c.shortlisted / c.total_candidates) * 100}%`}} />}
                            {c.approved > 0 && <div className="bg-green-600" style={{width: `${(c.approved / c.total_candidates) * 100}%`}} />}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="candidates">
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Candidates</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
                  </div>
                ) : !candidates?.length ? (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Users className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-slate-500 mb-2">No candidates yet</p>
                    <p className="text-sm text-slate-400">Add candidates directly or create a job with a referral link</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent border-slate-100">
                        <TableHead className="text-xs font-medium text-slate-400 uppercase cursor-pointer select-none hover:text-slate-600 transition-colors" onClick={() => handleSort("name")}>
                          <span className="flex items-center">Name <SortIcon field="name" /></span>
                        </TableHead>
                        <TableHead className="text-xs font-medium text-slate-400 uppercase cursor-pointer select-none hover:text-slate-600 transition-colors" onClick={() => handleSort("technical_score")}>
                          <span className="flex items-center">Technical <SortIcon field="technical_score" /></span>
                        </TableHead>
                        <TableHead className="text-xs font-medium text-slate-400 uppercase cursor-pointer select-none hover:text-slate-600 transition-colors" onClick={() => handleSort("final_score")}>
                          <span className="flex items-center">Potential <SortIcon field="final_score" /></span>
                        </TableHead>
                        <TableHead className="text-xs font-medium text-slate-400 uppercase cursor-pointer select-none hover:text-slate-600 transition-colors" onClick={() => handleSort("behavioral_alignment")}>
                          <span className="flex items-center">Behavioral <SortIcon field="behavioral_alignment" /></span>
                        </TableHead>
                        <TableHead className="text-xs font-medium text-slate-400 uppercase cursor-pointer select-none hover:text-slate-600 transition-colors" onClick={() => handleSort("years_experience")}>
                          <span className="flex items-center">Yrs Exp <SortIcon field="years_experience" /></span>
                        </TableHead>
                        <TableHead className="text-xs font-medium text-slate-400 uppercase">Status</TableHead>
                        <TableHead className="text-xs font-medium text-slate-400 uppercase">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedCandidates.map((c: any) => (
                        <TableRow
                          key={c.id}
                          className="cursor-pointer hover:bg-slate-50/50 border-slate-50 transition-colors"
                          onClick={() => setLocation(`/employer/candidates/${c.id}`)}
                        >
                          <TableCell>
                            <div>
                              <p className="font-medium text-slate-900">{c.name}</p>
                              <p className="text-xs text-slate-400">{c.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            {c.scores?.technical_score != null ? (
                              <span className="font-semibold text-slate-700">{Number(c.scores.technical_score).toFixed(0)}</span>
                            ) : <span className="text-slate-300">--</span>}
                          </TableCell>
                          <TableCell>
                            {c.scores?.final_score != null ? (
                              <span className="font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                                {Number(c.scores.final_score).toFixed(1)}
                              </span>
                            ) : <span className="text-slate-300">--</span>}
                          </TableCell>
                          <TableCell>
                            {c.scores?.behavioral_alignment != null ? (
                              <span className="font-semibold text-slate-700">{Number(c.scores.behavioral_alignment).toFixed(0)}</span>
                            ) : <span className="text-slate-300">--</span>}
                          </TableCell>
                          <TableCell>
                            {c.profile?.years_experience != null ? (
                              <span className="font-semibold text-slate-700">{Number(c.profile.years_experience).toFixed(0)}</span>
                            ) : <span className="text-slate-300">--</span>}
                          </TableCell>
                          <TableCell>
                            {c.parsed_status === "parsed" ? (
                              <Badge className="bg-emerald-50 text-emerald-700 border-0 font-medium">Parsed</Badge>
                            ) : c.parsed_status === "error" ? (
                              <Badge variant="destructive" className="font-medium">Error</Badge>
                            ) : (
                              <Badge variant="secondary" className="font-medium">Pending</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-teal-200 text-teal-600 hover:bg-teal-50 text-xs"
                                disabled={scoreMutation.isPending || c.parsed_status !== "parsed"}
                                onClick={(e) => { e.stopPropagation(); scoreMutation.mutate(c.id); }}
                              >
                                {scoreMutation.isPending ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <><Sparkles className="w-3 h-3 mr-1" /> AI Score</>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-slate-400 hover:text-red-600 hover:bg-red-50 px-2"
                                disabled={deleteCandidateMutation.isPending}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm(`Delete "${c.name}"? This will remove all their data and cannot be undone.`)) {
                                    deleteCandidateMutation.mutate(c.id);
                                  }
                                }}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="jobs">
            <div className="space-y-4">
              {jobsLoading ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
                </div>
              ) : !jobs?.length ? (
                <Card className="border-0 shadow-md">
                  <CardContent className="text-center py-16">
                    <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Briefcase className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-slate-500 mb-2">No job postings yet</p>
                    <p className="text-sm text-slate-400 mb-4">Create a job posting to generate referral links</p>
                    <Button onClick={() => setJobDialogOpen(true)} className="bg-gradient-to-r from-teal-600 to-emerald-600">
                      <Plus className="w-4 h-4 mr-2" /> Create Job Posting
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                jobs.map((job: any) => {
                  const isExpanded = expandedJobId === job.id;
                  const links = job.referral_links || [];
                  const hasQuestions = (job.question_count || 0) > 0;

                  return (
                    <motion.div key={job.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                      <Card className="border-0 shadow-md hover:shadow-lg transition-shadow">
                        <CardContent className="p-0">
                          <div
                            className="p-6 cursor-pointer"
                            onClick={() => setExpandedJobId(isExpanded ? null : job.id)}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-3 flex-1">
                                <div className="mt-1">
                                  {isExpanded ? (
                                    <ChevronDown className="w-5 h-5 text-slate-400" />
                                  ) : (
                                    <ChevronRight className="w-5 h-5 text-slate-400" />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-3 mb-2">
                                    <h3 className="text-lg font-bold text-slate-900">{job.title}</h3>
                                    <Badge className={job.status === "active" ? "bg-emerald-50 text-emerald-700 border-0" : "bg-slate-100 text-slate-500 border-0"}>
                                      {job.status}
                                    </Badge>
                                    {hasQuestions && (
                                      <Badge className="bg-blue-50 text-blue-700 border-0 text-xs">
                                        {job.question_count} questions
                                      </Badge>
                                    )}
                                  </div>
                                  {job.description && <p className="text-sm text-slate-500 mb-3 line-clamp-2">{job.description}</p>}
                                  <div className="flex items-center gap-4 text-xs text-slate-400">
                                    <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {job.candidate_count || 0} candidates</span>
                                    <span className="flex items-center gap-1"><Link2 className="w-3 h-3" /> {links.length} links</span>
                                  </div>

                                  {links.length > 0 && (
                                    <div className="mt-3 space-y-2">
                                      {links.slice(0, isExpanded ? undefined : 1).map((link: any) => {
                                        const linkUrl = `${window.location.origin}/refer/${link.slug || link.token}`;
                                        const isCopied = copiedLinkId === link.id;
                                        return (
                                          <div key={link.id} className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2">
                                            <Link2 className="w-3 h-3 text-teal-500 shrink-0" />
                                            <span className="text-xs text-slate-600 font-mono truncate flex-1">{linkUrl}</span>
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              className="h-7 px-2 text-xs"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                navigator.clipboard.writeText(linkUrl);
                                                setCopiedLinkId(link.id);
                                                toast({ title: "Link copied to clipboard!" });
                                                setTimeout(() => setCopiedLinkId(null), 3000);
                                              }}
                                            >
                                              {isCopied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                                            </Button>
                                          </div>
                                        );
                                      })}
                                      {!isExpanded && links.length > 1 && (
                                        <p className="text-xs text-slate-400 pl-5">+{links.length - 1} more links</p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex gap-2 ml-4" onClick={(e) => e.stopPropagation()}>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-xs"
                                  onClick={() => generateQuestionsMutation.mutate({ jobId: job.id, regenerate: hasQuestions })}
                                  disabled={generatingJobId === job.id}
                                >
                                  {generatingJobId === job.id ? (
                                    <Loader2 className="w-3 h-3 animate-spin mr-1" />
                                  ) : (
                                    <Brain className="w-3 h-3 mr-1" />
                                  )}
                                  {hasQuestions ? "Regenerate" : "Generate Questions"}
                                </Button>
                                <Button
                                  size="sm"
                                  className="bg-gradient-to-r from-teal-600 to-emerald-600 text-xs"
                                  onClick={() => createLinkMutation.mutate(job.id)}
                                  disabled={createLinkMutation.isPending}
                                >
                                  {copiedLink ? (
                                    <><Check className="w-3 h-3 mr-1" /> Copied!</>
                                  ) : createLinkMutation.isPending ? (
                                    <Loader2 className="w-3 h-3 animate-spin mr-1" />
                                  ) : (
                                    <><Link2 className="w-3 h-3 mr-1" /> New Link</>
                                  )}
                                </Button>
                              </div>
                            </div>
                          </div>

                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.3 }}
                                className="overflow-hidden"
                              >
                                <JobApplicantsPanel jobId={job.id} jobTitle={job.title} />
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })
              )}
            </div>
          </TabsContent>

          <TabsContent value="team">
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Team Members</CardTitle>
                <Button size="sm" className="bg-gradient-to-r from-teal-600 to-emerald-600" onClick={() => setInviteDialogOpen(true)}>
                  <UserPlus className="w-4 h-4 mr-2" /> Invite Member
                </Button>
              </CardHeader>
              <CardContent>
                {teamLoading ? (
                  <div className="space-y-3">
                    {[1, 2].map((i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
                  </div>
                ) : !teamMembers?.length && !invitations?.filter((i: any) => i.status === "pending").length ? (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Users className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-slate-500 mb-2">No team members yet</p>
                    <p className="text-sm text-slate-400 mb-4">Invite section heads to help manage hiring for specific roles</p>
                    <Button onClick={() => setInviteDialogOpen(true)} className="bg-gradient-to-r from-teal-600 to-emerald-600">
                      <UserPlus className="w-4 h-4 mr-2" /> Invite Your First Member
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {teamMembers && teamMembers.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-slate-500 mb-3 uppercase tracking-wider">Active Members</h4>
                        <div className="space-y-3">
                          {teamMembers.map((m: any) => (
                            <div key={m.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-emerald-500 rounded-xl flex items-center justify-center">
                                  <span className="text-white font-bold text-sm">{(m.name || m.email)?.[0]?.toUpperCase()}</span>
                                </div>
                                <div>
                                  <p className="font-medium text-slate-900">{m.name || m.email}</p>
                                  <p className="text-xs text-slate-400">{m.email}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <Badge className="bg-indigo-50 text-indigo-700 border-0 font-medium capitalize">{m.role?.replace(/_/g, " ")}</Badge>
                                {m.job_titles?.length > 0 && (
                                  <div className="flex gap-1">
                                    {m.job_titles.slice(0, 2).map((t: string, i: number) => (
                                      <Badge key={i} variant="secondary" className="text-xs">{t}</Badge>
                                    ))}
                                    {m.job_titles.length > 2 && <Badge variant="secondary" className="text-xs">+{m.job_titles.length - 2}</Badge>}
                                  </div>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-red-400 hover:text-red-600 hover:bg-red-50"
                                  onClick={() => removeMemberMutation.mutate(m.id)}
                                  disabled={removeMemberMutation.isPending}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {invitations && invitations.filter((i: any) => i.status === "pending").length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-slate-500 mb-3 uppercase tracking-wider">Pending Invitations</h4>
                        <div className="space-y-3">
                          {invitations.filter((i: any) => i.status === "pending").map((inv: any) => (
                            <div key={inv.id} className="p-4 rounded-xl bg-amber-50/50 border border-amber-100">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
                                    <Mail className="w-5 h-5 text-amber-600" />
                                  </div>
                                  <div>
                                    <p className="font-medium text-slate-900">{inv.name}</p>
                                    <p className="text-xs text-slate-400">{inv.email}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge className="bg-amber-50 text-amber-700 border-0">Pending</Badge>
                                  <Badge className="bg-indigo-50 text-indigo-700 border-0 capitalize">{inv.role?.replace(/_/g, " ")}</Badge>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-slate-400 hover:text-red-600"
                                    onClick={() => removeInviteMutation.mutate(inv.id)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-3 pl-13">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-3 text-xs bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                                  onClick={() => resendEmailToInvitee(inv)}
                                  disabled={resendingId === inv.id}
                                >
                                  {resendingId === inv.id ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Mail className="w-3.5 h-3.5 mr-1.5" />}
                                  {resendingId === inv.id ? "Sending..." : "Send Email"}
                                </Button>
                                <div className="w-px h-5 bg-slate-200 mx-1" />
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-3 text-xs bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                                  onClick={() => shareViaWhatsApp(inv)}
                                >
                                  <svg className="w-3.5 h-3.5 mr-1.5" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                                  WhatsApp
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-3 text-xs bg-red-50 border-red-200 text-red-600 hover:bg-red-100"
                                  onClick={() => shareViaGmail(inv)}
                                >
                                  <Mail className="w-3.5 h-3.5 mr-1.5" />
                                  Gmail
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-3 text-xs bg-blue-50 border-blue-200 text-blue-600 hover:bg-blue-100"
                                  onClick={() => shareViaOutlook(inv)}
                                >
                                  <Mail className="w-3.5 h-3.5 mr-1.5" />
                                  Outlook
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className={`h-8 px-3 text-xs ${copiedInviteId === inv.id ? "bg-teal-50 border-teal-300 text-teal-700" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"}`}
                                  onClick={() => copyInviteLink(inv)}
                                >
                                  {copiedInviteId === inv.id ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
                                  {copiedInviteId === inv.id ? "Copied!" : "Copy Link"}
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>Invite a section head or recruiter to manage hiring for specific roles.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); inviteMutation.mutate(); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="inv-name">Name</Label>
              <Input id="inv-name" value={inviteName} onChange={(e) => setInviteName(e.target.value)} required placeholder="Full name" className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inv-email">Email</Label>
              <Input id="inv-email" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} required placeholder="email@company.com" className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: "section_head", label: "Section Head", icon: Shield, desc: "Manage specific roles" },
                  { value: "recruiter", label: "Recruiter", icon: Users, desc: "View all candidates" },
                ].map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    className={`p-3 rounded-xl border-2 text-left transition-all ${inviteRole === r.value ? "border-teal-500 bg-teal-50" : "border-slate-200 hover:border-slate-300"}`}
                    onClick={() => setInviteRole(r.value)}
                  >
                    <r.icon className={`w-4 h-4 mb-1 ${inviteRole === r.value ? "text-teal-600" : "text-slate-400"}`} />
                    <p className={`text-sm font-medium ${inviteRole === r.value ? "text-teal-900" : "text-slate-700"}`}>{r.label}</p>
                    <p className="text-xs text-slate-400">{r.desc}</p>
                  </button>
                ))}
              </div>
            </div>
            {jobs && jobs.length > 0 && (
              <div className="space-y-2">
                <Label>Assign to Job Postings</Label>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {jobs.map((job: any) => (
                    <label key={job.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        checked={inviteJobIds.includes(job.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setInviteJobIds([...inviteJobIds, job.id]);
                          } else {
                            setInviteJobIds(inviteJobIds.filter((id: string) => id !== job.id));
                          }
                        }}
                      />
                      <span className="text-sm text-slate-700">{job.title}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <Button type="submit" className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 rounded-lg" disabled={inviteMutation.isPending}>
              {inviteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Send Invitation
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Candidate</DialogTitle>
            <DialogDescription>Upload a CV to create a new candidate profile.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); addMutation.mutate(); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cand-name">Name</Label>
              <Input id="cand-name" value={formName} onChange={(e) => setFormName(e.target.value)} required className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cand-email">Email</Label>
              <Input id="cand-email" type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} required className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cand-cv">CV File</Label>
              <Input id="cand-cv" type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFormFile(e.target.files?.[0] || null)} className="rounded-lg" />
            </div>
            <Button type="submit" className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 rounded-lg" disabled={addMutation.isPending}>
              {addMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Candidate
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={jobDialogOpen} onOpenChange={(v) => { setJobDialogOpen(v); if (!v) { setAiMode(false); setAiPrompt(""); } }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Job Posting</DialogTitle>
            <DialogDescription>Create a job manually or use AI to generate requirements from a description.</DialogDescription>
          </DialogHeader>

          {!aiMode ? (
            <>
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-4 mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">AI-Powered Job Creation</p>
                    <p className="text-xs text-slate-500">Describe what you need and AI will generate the full job posting</p>
                  </div>
                  <Button size="sm" variant="outline" className="border-indigo-200 text-indigo-600 hover:bg-indigo-50" onClick={() => setAiMode(true)}>
                    Try AI
                  </Button>
                </div>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); createJobMutation.mutate(); }} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="job-title">Job Title</Label>
                  <Input id="job-title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} required placeholder="e.g. Senior Software Engineer" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="job-desc">Description</Label>
                  <Textarea id="job-desc" value={jobDesc} onChange={(e) => setJobDesc(e.target.value)} placeholder="Describe the role..." rows={3} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="job-skills">Required Skills (comma-separated)</Label>
                  <Input id="job-skills" value={jobSkills} onChange={(e) => setJobSkills(e.target.value)} placeholder="e.g. React, Node.js, Python" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="job-exp">Min. Years of Experience</Label>
                  <Input id="job-exp" type="number" min={0} value={jobExperienceMin} onChange={(e) => setJobExperienceMin(parseInt(e.target.value) || 0)} className="rounded-lg" />
                </div>
                <Button type="submit" className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 rounded-lg" disabled={createJobMutation.isPending}>
                  {createJobMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Job Posting
                </Button>
              </form>
            </>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ai-prompt">Describe what you're looking for</Label>
                <Textarea
                  id="ai-prompt"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g. We need a senior BIM engineer with 5+ years of Revit experience for a large infrastructure project. They should know Navisworks, Civil 3D, and have strong coordination skills..."
                  rows={5}
                  className="rounded-lg"
                />
                <p className="text-xs text-slate-400">The more detail you provide, the better the AI recommendations will be.</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setAiMode(false)}
                >
                  Back to Manual
                </Button>
                <Button
                  className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600"
                  onClick={() => aiRecommendMutation.mutate()}
                  disabled={aiRecommendMutation.isPending || aiPrompt.length < 10}
                >
                  {aiRecommendMutation.isPending ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
                  ) : (
                    <><Sparkles className="w-4 h-4 mr-2" /> Generate Job Posting</>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={campaignDialogOpen} onOpenChange={setCampaignDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Hiring Campaign</DialogTitle>
            <DialogDescription>Set up a new enterprise hiring campaign</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label>Campaign Name *</Label>
              <Input value={campaignName} onChange={(e) => setCampaignName(e.target.value)} placeholder="e.g., Q1 2026 Infrastructure Expansion" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Project Name</Label>
                <Input value={campaignProject} onChange={(e) => setCampaignProject(e.target.value)} placeholder="e.g., NEOM Bay Phase 2" />
              </div>
              <div>
                <Label>Business Unit</Label>
                <Input value={campaignBU} onChange={(e) => setCampaignBU(e.target.value)} placeholder="e.g., Structural Engineering" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Location</Label>
                <Input value={campaignLocation} onChange={(e) => setCampaignLocation(e.target.value)} placeholder="e.g., Riyadh, KSA" />
              </div>
              <div>
                <Label>Deadline</Label>
                <Input type="date" value={campaignDeadline} onChange={(e) => setCampaignDeadline(e.target.value)} />
              </div>
            </div>
            <Button
              className="w-full bg-gradient-to-r from-teal-600 to-emerald-600"
              onClick={() => createCampaignMutation.mutate()}
              disabled={!campaignName.trim() || createCampaignMutation.isPending}
            >
              {createCampaignMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
              Create Campaign
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
