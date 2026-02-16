import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams, Link } from "wouter";
import { motion } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Plus, Loader2, Briefcase, Target, Brain, Users, FileCheck,
  ChevronLeft, Calendar, MapPin, Building2, Layers, CheckCircle2,
  XCircle, Clock, Filter, Zap, Shield, ClipboardList,
  TrendingUp, AlertTriangle, Eye, Download, Play, UserPlus,
  Upload, MessageSquare, ArrowRight, BarChart3, ThumbsUp, ThumbsDown,
  Pause, MoreHorizontal, Settings, FileText, Pencil, Trash2,
  Link2, Copy, Check
} from "lucide-react";

const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.04, duration: 0.3, ease: "easeOut" },
  }),
};

const STAGES: { key: string; label: string; color: string; textColor: string; bgLight: string; icon: any }[] = [
  { key: "sourced", label: "Sourced", color: "bg-slate-400", textColor: "text-slate-700", bgLight: "bg-slate-50", icon: Users },
  { key: "cv_parsed", label: "CV Parsed", color: "bg-blue-500", textColor: "text-blue-700", bgLight: "bg-blue-50", icon: FileCheck },
  { key: "screened", label: "Screened", color: "bg-amber-500", textColor: "text-amber-700", bgLight: "bg-amber-50", icon: Filter },
  { key: "assessed", label: "Assessed", color: "bg-purple-500", textColor: "text-purple-700", bgLight: "bg-purple-50", icon: Brain },
  { key: "scored", label: "Scored", color: "bg-indigo-500", textColor: "text-indigo-700", bgLight: "bg-indigo-50", icon: Target },
  { key: "shortlisted", label: "Shortlisted", color: "bg-emerald-500", textColor: "text-emerald-700", bgLight: "bg-emerald-50", icon: CheckCircle2 },
  { key: "approved", label: "Approved", color: "bg-green-600", textColor: "text-green-700", bgLight: "bg-green-50", icon: Shield },
  { key: "rejected", label: "Rejected", color: "bg-red-500", textColor: "text-red-700", bgLight: "bg-red-50", icon: XCircle },
];

export default function CampaignDetail() {
  const params = useParams<{ id: string }>();
  const campaignId = params.id;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [addRoleOpen, setAddRoleOpen] = useState(false);
  const [editRoleOpen, setEditRoleOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [addCandidatesOpen, setAddCandidatesOpen] = useState(false);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approvalCcId, setApprovalCcId] = useState<string | null>(null);
  const [approvalDecision, setApprovalDecision] = useState("interview");
  const [approvalComments, setApprovalComments] = useState("");
  const [csvText, setCsvText] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [roleDiscipline, setRoleDiscipline] = useState("");
  const [roleExpMin, setRoleExpMin] = useState(0);
  const [roleExpMax, setRoleExpMax] = useState(99);
  const [roleHiresNeeded, setRoleHiresNeeded] = useState(1);
  const [roleAssessmentDepth, setRoleAssessmentDepth] = useState("standard");
  const [roleSkills, setRoleSkills] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editDiscipline, setEditDiscipline] = useState("");
  const [editExpMin, setEditExpMin] = useState(0);
  const [editExpMax, setEditExpMax] = useState(99);
  const [editHiresNeeded, setEditHiresNeeded] = useState(1);
  const [editAssessmentDepth, setEditAssessmentDepth] = useState("standard");
  const [editSkills, setEditSkills] = useState("");
  const [editStatus, setEditStatus] = useState("active");
  const [stageFilter, setStageFilter] = useState<string>("all");

  const { data: campaign, isLoading } = useQuery<any>({
    queryKey: ["/api/campaigns", campaignId],
    queryFn: async () => {
      const res = await fetch(`/api/campaigns/${campaignId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("daleel_token")}` },
      });
      if (!res.ok) throw new Error("Failed to load campaign");
      return res.json();
    },
  });

  const roles = campaign?.roles || [];
  const pipeline = campaign?.pipeline || {};

  const { data: roleCandidates, isLoading: candidatesLoading } = useQuery<any[]>({
    queryKey: ["/api/campaigns", campaignId, "roles", selectedRoleId || roles[0]?.id, "candidates"],
    queryFn: async () => {
      const roleId = selectedRoleId || roles[0]?.id;
      if (!roleId) return [];
      const res = await fetch(`/api/campaigns/${campaignId}/roles/${roleId}/candidates`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("daleel_token")}` },
      });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!campaign && roles.length > 0,
  });

  const { data: approvals } = useQuery<any[]>({
    queryKey: ["/api/campaigns", campaignId, "approvals"],
    queryFn: async () => {
      const res = await fetch(`/api/campaigns/${campaignId}/approvals`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("daleel_token")}` },
      });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!campaign,
  });

  const addRoleMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/campaigns/${campaignId}/roles`, {
        title: roleTitle,
        discipline: roleDiscipline || undefined,
        experience_min: roleExpMin,
        experience_max: roleExpMax,
        hires_needed: roleHiresNeeded,
        assessment_depth: roleAssessmentDepth,
        skills_required: roleSkills.split(",").map(s => s.trim()).filter(Boolean),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      toast({ title: "Role added to campaign" });
      setAddRoleOpen(false);
      setRoleTitle(""); setRoleDiscipline(""); setRoleSkills("");
      setRoleExpMin(0); setRoleExpMax(99); setRoleHiresNeeded(1);
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const editRoleMutation = useMutation({
    mutationFn: async () => {
      if (!editingRole) throw new Error("No role selected");
      const res = await apiRequest("PUT", `/api/campaigns/${campaignId}/roles/${editingRole.id}`, {
        title: editTitle,
        discipline: editDiscipline || undefined,
        experience_min: editExpMin,
        experience_max: editExpMax,
        hires_needed: editHiresNeeded,
        assessment_depth: editAssessmentDepth,
        skills_required: editSkills.split(",").map((s: string) => s.trim()).filter(Boolean),
        status: editStatus,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      toast({ title: "Role updated successfully" });
      setEditRoleOpen(false);
      setEditingRole(null);
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: async (roleId: string) => {
      const res = await apiRequest("DELETE", `/api/campaigns/${campaignId}/roles/${roleId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      toast({ title: "Role deleted" });
      if (selectedRoleId === editingRole?.id) setSelectedRoleId(null);
    },
    onError: (e: Error) => {
      toast({ title: "Cannot delete role", description: e.message, variant: "destructive" });
    },
  });

  const openEditRole = (role: any) => {
    setEditingRole(role);
    setEditTitle(role.title || "");
    setEditDiscipline(role.discipline || "");
    setEditExpMin(role.experience_min ?? 0);
    setEditExpMax(role.experience_max ?? 99);
    setEditHiresNeeded(role.hires_needed ?? 1);
    setEditAssessmentDepth(role.assessment_depth || "standard");
    const skills = role.skills_required;
    setEditSkills(Array.isArray(skills) ? skills.join(", ") : typeof skills === "string" ? (() => { try { return JSON.parse(skills).join(", "); } catch { return skills; } })() : "");
    setEditStatus(role.status || "active");
    setEditRoleOpen(true);
  };

  const addCandidatesMutation = useMutation({
    mutationFn: async () => {
      const roleId = selectedRoleId || roles[0]?.id;
      if (!roleId) throw new Error("Select a role first");

      const csvData: any[] = [];
      if (csvText.trim()) {
        const lines = csvText.trim().split("\n");
        for (const line of lines) {
          const parts = line.split(",").map(s => s.trim());
          if (parts.length >= 2) {
            csvData.push({ name: parts[0], email: parts[1], phone: parts[2] || "" });
          }
        }
      }

      const res = await apiRequest("POST", `/api/campaigns/${campaignId}/roles/${roleId}/candidates`, {
        csv_data: csvData,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "roles"] });
      toast({ title: `Added ${data.added} candidates` });
      setAddCandidatesOpen(false);
      setCsvText("");
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const screenMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/campaigns/${campaignId}/screen`, {
        campaign_role_id: selectedRoleId || roles[0]?.id || undefined,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      const r = data.results;
      toast({ title: `Screening complete: ${r.passed} passed, ${r.conditional} conditional, ${r.rejected} rejected, ${r.skipped} skipped` });
    },
    onError: (e: Error) => {
      toast({ title: "Screening failed", description: e.message, variant: "destructive" });
    },
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!approvalCcId) throw new Error("No candidate selected");
      const res = await apiRequest("POST", `/api/campaigns/${campaignId}/candidates/${approvalCcId}/approve`, {
        decision: approvalDecision,
        comments: approvalComments || undefined,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      toast({ title: "Decision recorded" });
      setApprovalOpen(false);
      setApprovalCcId(null);
      setApprovalComments("");
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const activateMutation = useMutation({
    mutationFn: async (status: string) => {
      const res = await apiRequest("PUT", `/api/campaigns/${campaignId}`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      toast({ title: "Campaign status updated" });
    },
  });

  const [generatingRoleId, setGeneratingRoleId] = useState<string | null>(null);
  const [copiedRoleLink, setCopiedRoleLink] = useState<string | null>(null);

  const createAssessmentLinkMutation = useMutation({
    mutationFn: async (jobPostingId: string) => {
      const res = await apiRequest("POST", `/api/jobs/${jobPostingId}/referral-link`, {
        max_uses: 0,
        expires_in_days: 30,
      });
      return res.json();
    },
    onSuccess: (data, jobPostingId) => {
      const link = `${window.location.origin}/refer/${data.token}`;
      navigator.clipboard.writeText(link);
      const role = roles.find((r: any) => r.job_posting_id === jobPostingId);
      setCopiedRoleLink(role?.id || null);
      toast({ title: "Assessment link copied to clipboard!" });
      setTimeout(() => setCopiedRoleLink(null), 3000);
    },
    onError: (e: Error) => {
      toast({ title: "Error creating link", description: e.message, variant: "destructive" });
    },
  });

  const generateQuestionsMutation = useMutation({
    mutationFn: async ({ jobPostingId, regenerate }: { jobPostingId: string; regenerate?: boolean }) => {
      const url = regenerate
        ? `/api/jobs/${jobPostingId}/generate-questions?regenerate=true`
        : `/api/jobs/${jobPostingId}/generate-questions`;
      const res = await apiRequest("POST", url);
      return res.json();
    },
    onSuccess: (data) => {
      if (data.already_exists) {
        toast({ title: `${data.generated} questions already exist for this role` });
      } else {
        toast({ title: `Generated ${data.generated} assessment questions` });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      setGeneratingRoleId(null);
    },
    onError: (e: Error) => {
      toast({ title: "Error generating questions", description: e.message, variant: "destructive" });
      setGeneratingRoleId(null);
    },
  });

  const scoreMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/campaigns/${campaignId}/score-candidates`, {
        campaign_role_id: selectedRoleId || roles[0]?.id || undefined,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      toast({ title: `Scoring complete: ${data.scored} scored, ${data.errors} errors` });
    },
    onError: (e: Error) => {
      toast({ title: "Scoring failed", description: e.message, variant: "destructive" });
    },
  });

  const shortlistMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/campaigns/${campaignId}/auto-shortlist`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      toast({ title: `Auto-shortlist: ${data.shortlisted} of ${data.total_scored} candidates shortlisted` });
    },
    onError: (e: Error) => {
      toast({ title: "Shortlisting failed", description: e.message, variant: "destructive" });
    },
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/campaigns/${campaignId}/export`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("daleel_token")}` },
      });
      if (!res.ok) throw new Error("Export failed");
      return res.json();
    },
    onSuccess: (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `campaign-${campaign?.name || "export"}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Export downloaded" });
    },
  });

  const filteredCandidates = useMemo(() => {
    if (!roleCandidates) return [];
    if (stageFilter === "all") return roleCandidates;
    return roleCandidates.filter(c => c.stage === stageFilter);
  }, [roleCandidates, stageFilter]);

  const activeRoleId = selectedRoleId || roles[0]?.id;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white p-8">
        <div className="max-w-7xl mx-auto space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">Campaign not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.04 } } }}>
          <motion.div variants={fadeIn} custom={0} className="flex items-center gap-2 mb-4">
            <Button variant="ghost" size="sm" onClick={() => setLocation("/employer/dashboard")}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Dashboard
            </Button>
          </motion.div>

          <motion.div variants={fadeIn} custom={1} className="flex items-start justify-between mb-6">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900">{campaign.name}</h1>
                <Badge className={`text-xs ${campaign.status === "active" ? "bg-emerald-100 text-emerald-700" : campaign.status === "draft" ? "bg-slate-100 text-slate-700" : "bg-amber-100 text-amber-700"}`}>
                  {campaign.status}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-slate-500 mt-1">
                {campaign.project_name && <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> {campaign.project_name}</span>}
                {campaign.location && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {campaign.location}</span>}
                {campaign.business_unit && <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {campaign.business_unit}</span>}
                {campaign.deadline && <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Due {new Date(campaign.deadline).toLocaleDateString()}</span>}
              </div>
            </div>
            <div className="flex gap-2">
              {campaign.status === "draft" && (
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => activateMutation.mutate("active")}>
                  <Play className="w-4 h-4 mr-1" /> Activate
                </Button>
              )}
              {campaign.status === "active" && (
                <Button size="sm" variant="outline" onClick={() => activateMutation.mutate("paused")}>
                  <Pause className="w-4 h-4 mr-1" /> Pause
                </Button>
              )}
              {campaign.status === "paused" && (
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => activateMutation.mutate("active")}>
                  <Play className="w-4 h-4 mr-1" /> Resume
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => scoreMutation.mutate()} disabled={scoreMutation.isPending}>
                <Target className="w-4 h-4 mr-1" /> {scoreMutation.isPending ? "Scoring..." : "Score All"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => shortlistMutation.mutate()} disabled={shortlistMutation.isPending}>
                <CheckCircle2 className="w-4 h-4 mr-1" /> {shortlistMutation.isPending ? "..." : "Auto-Shortlist"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => exportMutation.mutate()}>
                <Download className="w-4 h-4 mr-1" /> Export
              </Button>
            </div>
          </motion.div>

          <motion.div variants={fadeIn} custom={2} className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 mb-6">
            {STAGES.map(stage => {
              const count = pipeline[stage.key] || (stage.key === "rejected" ? (pipeline.rejected_stage || 0) : 0);
              return (
                <Card key={stage.key} className="border-0 shadow-sm">
                  <CardContent className="p-3 text-center">
                    <div className={`w-8 h-8 ${stage.color} rounded-lg flex items-center justify-center mx-auto mb-1`}>
                      <stage.icon className="w-4 h-4 text-white" />
                    </div>
                    <p className="text-xl font-bold text-slate-900">{count}</p>
                    <p className="text-[10px] font-medium text-slate-400 uppercase">{stage.label}</p>
                  </CardContent>
                </Card>
              );
            })}
          </motion.div>

          <Tabs defaultValue="roles" className="space-y-4">
            <TabsList className="bg-slate-100/50 p-1">
              <TabsTrigger value="roles" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">Roles & Pipeline</TabsTrigger>
              <TabsTrigger value="governance" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">Governance</TabsTrigger>
            </TabsList>

            <TabsContent value="roles">
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-12 lg:col-span-3">
                  <Card className="border-0 shadow-md">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm">Campaign Roles</CardTitle>
                        <Button size="sm" variant="ghost" onClick={() => setAddRoleOpen(true)}>
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {roles.length === 0 ? (
                        <div className="text-center py-6">
                          <Layers className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs text-slate-400">No roles defined</p>
                          <Button size="sm" variant="outline" className="mt-2 text-xs" onClick={() => setAddRoleOpen(true)}>
                            <Plus className="w-3 h-3 mr-1" /> Add Role
                          </Button>
                        </div>
                      ) : (
                        roles.map((role: any) => (
                          <div
                            key={role.id}
                            className={`p-3 rounded-lg cursor-pointer transition-all ${
                              activeRoleId === role.id
                                ? "bg-teal-50 border border-teal-200"
                                : "bg-slate-50 border border-transparent hover:border-slate-200"
                            }`}
                            onClick={() => {
                              setSelectedRoleId(role.id);
                              queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "roles", role.id, "candidates"] });
                            }}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-sm font-medium text-slate-900 truncate flex-1">{role.title}</p>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
                                  onClick={(e) => { e.stopPropagation(); openEditRole(role); }}
                                  title="Edit role"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  className="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-600 transition-colors"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (confirm(`Delete role "${role.title}"? This cannot be undone.`)) {
                                      deleteRoleMutation.mutate(role.id);
                                    }
                                  }}
                                  title="Delete role"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                                <Badge variant="outline" className="text-[10px] ml-1">{role.candidate_count || 0}</Badge>
                              </div>
                            </div>
                            {role.discipline && (
                              <p className="text-[11px] text-slate-500">{role.discipline}</p>
                            )}
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                              <span>{role.experience_min}-{role.experience_max} yrs</span>
                              <span>·</span>
                              <span>{role.hires_needed} hire{role.hires_needed > 1 ? "s" : ""}</span>
                              <span>·</span>
                              <span className="capitalize">{role.assessment_depth}</span>
                            </div>
                            {role.job_posting_id && (
                              <div className="mt-2 flex gap-1 items-center">
                                {role.questions_count > 0 ? (
                                  <>
                                    <Badge variant="secondary" className="text-[10px] h-5 bg-emerald-50 text-emerald-700 border-emerald-200">
                                      <CheckCircle2 className="w-3 h-3 mr-1" />
                                      {role.questions_count} Questions
                                    </Badge>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-6 text-[10px] px-2 text-amber-600 hover:text-amber-700"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (confirm(`Regenerate questions for "${role.title}"? This will replace the existing ${role.questions_count} questions.`)) {
                                          setGeneratingRoleId(role.id);
                                          generateQuestionsMutation.mutate({ jobPostingId: role.job_posting_id, regenerate: true });
                                        }
                                      }}
                                      disabled={generatingRoleId === role.id && generateQuestionsMutation.isPending}
                                    >
                                      {generatingRoleId === role.id && generateQuestionsMutation.isPending ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <>
                                          <Zap className="w-3 h-3 mr-1" />
                                          Regenerate
                                        </>
                                      )}
                                    </Button>
                                  </>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 text-[10px] px-2"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setGeneratingRoleId(role.id);
                                      generateQuestionsMutation.mutate({ jobPostingId: role.job_posting_id });
                                    }}
                                    disabled={generatingRoleId === role.id && generateQuestionsMutation.isPending}
                                  >
                                    {generatingRoleId === role.id && generateQuestionsMutation.isPending ? (
                                      <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                    ) : (
                                      <Zap className="w-3 h-3 mr-1" />
                                    )}
                                    {generatingRoleId === role.id && generateQuestionsMutation.isPending ? "Generating..." : "Gen Questions"}
                                  </Button>
                                )}
                              </div>
                            )}
                            {role.job_posting_id && (
                              <div className="mt-1.5">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className={`h-6 text-[10px] px-2 w-full justify-start ${
                                    copiedRoleLink === role.id ? "text-emerald-600" : "text-blue-600 hover:text-blue-700"
                                  }`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    createAssessmentLinkMutation.mutate(role.job_posting_id);
                                  }}
                                  disabled={createAssessmentLinkMutation.isPending}
                                >
                                  {copiedRoleLink === role.id ? (
                                    <>
                                      <Check className="w-3 h-3 mr-1" />
                                      Link Copied!
                                    </>
                                  ) : createAssessmentLinkMutation.isPending ? (
                                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                  ) : (
                                    <>
                                      <Link2 className="w-3 h-3 mr-1" />
                                      Copy Assessment Link
                                    </>
                                  )}
                                </Button>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                </div>

                <div className="col-span-12 lg:col-span-9">
                  <Card className="border-0 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-base">Candidate Pipeline</CardTitle>
                          <CardDescription className="text-xs">
                            {roles.find((r: any) => r.id === activeRoleId)?.title || "Select a role"}
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                          <Select value={stageFilter} onValueChange={setStageFilter}>
                            <SelectTrigger className="h-8 text-xs w-32">
                              <SelectValue placeholder="All stages" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All Stages</SelectItem>
                              {STAGES.map(s => (
                                <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button size="sm" variant="outline" className="text-xs" onClick={() => {
                            setSelectedRoleId(activeRoleId);
                            setAddCandidatesOpen(true);
                          }}>
                            <UserPlus className="w-3.5 h-3.5 mr-1" /> Add
                          </Button>
                          <Button
                            size="sm"
                            className="bg-amber-500 hover:bg-amber-600 text-xs"
                            onClick={() => screenMutation.mutate()}
                            disabled={screenMutation.isPending}
                          >
                            {screenMutation.isPending ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Filter className="w-3.5 h-3.5 mr-1" />}
                            Screen
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {candidatesLoading ? (
                        <div className="space-y-2">
                          {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                        </div>
                      ) : !filteredCandidates?.length ? (
                        <div className="text-center py-12">
                          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                          <p className="text-sm text-slate-500 mb-2">No candidates in this pipeline</p>
                          <p className="text-xs text-slate-400 mb-4">Add candidates via CSV or manually to begin screening</p>
                          <Button size="sm" variant="outline" onClick={() => { setSelectedRoleId(activeRoleId); setAddCandidatesOpen(true); }}>
                            <UserPlus className="w-4 h-4 mr-1" /> Add Candidates
                          </Button>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow className="hover:bg-transparent border-slate-100">
                                <TableHead className="text-xs font-medium text-slate-400 uppercase">Candidate</TableHead>
                                <TableHead className="text-xs font-medium text-slate-400 uppercase">Stage</TableHead>
                                <TableHead className="text-xs font-medium text-slate-400 uppercase">Screening</TableHead>
                                <TableHead className="text-xs font-medium text-slate-400 uppercase">Exp</TableHead>
                                <TableHead className="text-xs font-medium text-slate-400 uppercase">Tech</TableHead>
                                <TableHead className="text-xs font-medium text-slate-400 uppercase">Score</TableHead>
                                <TableHead className="text-xs font-medium text-slate-400 uppercase">Decision</TableHead>
                                <TableHead className="text-xs font-medium text-slate-400 uppercase">Actions</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {filteredCandidates.map((cc: any) => {
                                const stageInfo = STAGES.find(s => s.key === cc.stage);
                                return (
                                  <TableRow key={cc.id} className="border-slate-50">
                                    <TableCell>
                                      <div>
                                        <p className="text-sm font-medium text-slate-900">{cc.name}</p>
                                        <p className="text-xs text-slate-400">{cc.email}</p>
                                      </div>
                                    </TableCell>
                                    <TableCell>
                                      <Badge className={`text-[10px] ${stageInfo?.bgLight || "bg-slate-50"} ${stageInfo?.textColor || "text-slate-600"} border-0`}>
                                        {stageInfo?.label || cc.stage}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>
                                      {cc.screening_decision ? (
                                        <Badge className={`text-[10px] border-0 ${
                                          cc.screening_decision === "pass" ? "bg-green-100 text-green-700" :
                                          cc.screening_decision === "conditional" ? "bg-amber-100 text-amber-700" :
                                          "bg-red-100 text-red-700"
                                        }`}>
                                          {cc.screening_decision}
                                        </Badge>
                                      ) : <span className="text-xs text-slate-300">--</span>}
                                    </TableCell>
                                    <TableCell>
                                      <span className="text-sm text-slate-700">
                                        {cc.years_experience != null ? `${Number(cc.years_experience).toFixed(0)}y` : "--"}
                                      </span>
                                    </TableCell>
                                    <TableCell>
                                      <span className="text-sm font-medium text-slate-700">
                                        {cc.technical_score != null ? Number(cc.technical_score).toFixed(0) : "--"}
                                      </span>
                                    </TableCell>
                                    <TableCell>
                                      {cc.final_potential_score != null ? (
                                        <span className="text-sm font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                                          {Number(cc.final_potential_score).toFixed(1)}
                                        </span>
                                      ) : <span className="text-xs text-slate-300">--</span>}
                                    </TableCell>
                                    <TableCell>
                                      {cc.final_decision ? (
                                        <Badge className={`text-[10px] border-0 ${
                                          cc.final_decision === "interview" || cc.final_decision === "approve" ? "bg-green-100 text-green-700" :
                                          cc.final_decision === "hold" ? "bg-amber-100 text-amber-700" :
                                          cc.final_decision === "reject" ? "bg-red-100 text-red-700" :
                                          "bg-slate-100 text-slate-700"
                                        }`}>
                                          {cc.final_decision}
                                        </Badge>
                                      ) : <span className="text-xs text-slate-300">--</span>}
                                    </TableCell>
                                    <TableCell>
                                      <div className="flex items-center gap-1">
                                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0"
                                          onClick={() => setLocation(`/employer/candidates/${cc.candidate_id}`)}>
                                          <Eye className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0"
                                          onClick={() => {
                                            setApprovalCcId(cc.id);
                                            setApprovalOpen(true);
                                          }}>
                                          <ClipboardList className="w-3.5 h-3.5" />
                                        </Button>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="governance">
              <Card className="border-0 shadow-md">
                <CardHeader>
                  <CardTitle className="text-base">Decision History & Audit Trail</CardTitle>
                  <CardDescription className="text-xs">All approval decisions with timestamp and evidence</CardDescription>
                </CardHeader>
                <CardContent>
                  {!approvals?.length ? (
                    <div className="text-center py-12">
                      <Shield className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm text-slate-500">No decisions recorded yet</p>
                      <p className="text-xs text-slate-400">Decisions will appear here once reviewers evaluate candidates</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {approvals.map((a: any) => (
                        <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg bg-slate-50">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            a.decision === "interview" || a.decision === "approve" ? "bg-green-100" :
                            a.decision === "reject" ? "bg-red-100" :
                            a.decision === "hold" ? "bg-amber-100" : "bg-slate-100"
                          }`}>
                            {a.decision === "interview" || a.decision === "approve" ? <ThumbsUp className="w-4 h-4 text-green-600" /> :
                             a.decision === "reject" ? <ThumbsDown className="w-4 h-4 text-red-600" /> :
                             <Clock className="w-4 h-4 text-amber-600" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-slate-900">{a.decided_by_name}</span>
                              <Badge className={`text-[10px] border-0 ${
                                a.decision === "interview" || a.decision === "approve" ? "bg-green-100 text-green-700" :
                                a.decision === "reject" ? "bg-red-100 text-red-700" :
                                "bg-amber-100 text-amber-700"
                              }`}>
                                {a.decision}
                              </Badge>
                              <span className="text-xs text-slate-400">{a.candidate_name}</span>
                            </div>
                            {a.comments && <p className="text-xs text-slate-600 mt-1">{a.comments}</p>}
                            <p className="text-[10px] text-slate-400 mt-1">
                              {new Date(a.created_at).toLocaleString()}
                              {a.previous_decision && <span> · Changed from: {a.previous_decision}</span>}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>

      <Dialog open={addRoleOpen} onOpenChange={setAddRoleOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Role to Campaign</DialogTitle>
            <DialogDescription>Define a role with requirements and screening criteria</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label>Role Title *</Label>
              <Input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="e.g., Senior Structural Engineer" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Discipline</Label>
                <Select value={roleDiscipline} onValueChange={setRoleDiscipline}>
                  <SelectTrigger><SelectValue placeholder="Select discipline" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mechanical">Mechanical Engineering</SelectItem>
                    <SelectItem value="electrical">Electrical Engineering</SelectItem>
                    <SelectItem value="structural">Structural Engineering</SelectItem>
                    <SelectItem value="civil">Civil Engineering</SelectItem>
                    <SelectItem value="gis">GIS / Geomatics</SelectItem>
                    <SelectItem value="architecture">Architecture</SelectItem>
                    <SelectItem value="environmental">Environmental Engineering</SelectItem>
                    <SelectItem value="project_management">Project Management</SelectItem>
                    <SelectItem value="geotechnical">Geotechnical Engineering</SelectItem>
                    <SelectItem value="water">Water & Wastewater</SelectItem>
                    <SelectItem value="transportation">Transportation Engineering</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Assessment Depth</Label>
                <Select value={roleAssessmentDepth} onValueChange={setRoleAssessmentDepth}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Basic (10 questions)</SelectItem>
                    <SelectItem value="standard">Standard (20 questions)</SelectItem>
                    <SelectItem value="advanced">Advanced (30 questions)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Min Experience (yrs)</Label>
                <Input type="number" value={roleExpMin} onChange={(e) => setRoleExpMin(Number(e.target.value))} />
              </div>
              <div>
                <Label>Max Experience (yrs)</Label>
                <Input type="number" value={roleExpMax} onChange={(e) => setRoleExpMax(Number(e.target.value))} />
              </div>
              <div>
                <Label>Hires Needed</Label>
                <Input type="number" value={roleHiresNeeded} onChange={(e) => setRoleHiresNeeded(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <Label>Required Skills (comma-separated)</Label>
              <Input value={roleSkills} onChange={(e) => setRoleSkills(e.target.value)} placeholder="e.g., AutoCAD, ETABS, SAP2000, Steel Design" />
            </div>
            <Button
              className="w-full bg-gradient-to-r from-teal-600 to-emerald-600"
              onClick={() => addRoleMutation.mutate()}
              disabled={!roleTitle.trim() || addRoleMutation.isPending}
            >
              {addRoleMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
              Add Role
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editRoleOpen} onOpenChange={setEditRoleOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Role</DialogTitle>
            <DialogDescription>Update role details and requirements</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label>Role Title *</Label>
              <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="e.g., Senior Structural Engineer" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Discipline</Label>
                <Select value={editDiscipline} onValueChange={setEditDiscipline}>
                  <SelectTrigger><SelectValue placeholder="Select discipline" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mechanical">Mechanical Engineering</SelectItem>
                    <SelectItem value="electrical">Electrical Engineering</SelectItem>
                    <SelectItem value="structural">Structural Engineering</SelectItem>
                    <SelectItem value="civil">Civil Engineering</SelectItem>
                    <SelectItem value="gis">GIS / Geomatics</SelectItem>
                    <SelectItem value="architecture">Architecture</SelectItem>
                    <SelectItem value="environmental">Environmental Engineering</SelectItem>
                    <SelectItem value="project_management">Project Management</SelectItem>
                    <SelectItem value="geotechnical">Geotechnical Engineering</SelectItem>
                    <SelectItem value="water">Water & Wastewater</SelectItem>
                    <SelectItem value="transportation">Transportation Engineering</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Assessment Depth</Label>
                <Select value={editAssessmentDepth} onValueChange={setEditAssessmentDepth}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Basic (10 questions)</SelectItem>
                    <SelectItem value="standard">Standard (20 questions)</SelectItem>
                    <SelectItem value="advanced">Advanced (30 questions)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Min Experience (yrs)</Label>
                <Input type="number" value={editExpMin} onChange={(e) => setEditExpMin(Number(e.target.value))} />
              </div>
              <div>
                <Label>Max Experience (yrs)</Label>
                <Input type="number" value={editExpMax} onChange={(e) => setEditExpMax(Number(e.target.value))} />
              </div>
              <div>
                <Label>Hires Needed</Label>
                <Input type="number" value={editHiresNeeded} onChange={(e) => setEditHiresNeeded(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <Label>Required Skills (comma-separated)</Label>
              <Input value={editSkills} onChange={(e) => setEditSkills(e.target.value)} placeholder="e.g., AutoCAD, ETABS, SAP2000" />
            </div>
            <div>
              <Label>Status</Label>
              <Select value={editStatus} onValueChange={setEditStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              className="w-full bg-gradient-to-r from-teal-600 to-emerald-600"
              onClick={() => editRoleMutation.mutate()}
              disabled={!editTitle.trim() || editRoleMutation.isPending}
            >
              {editRoleMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={addCandidatesOpen} onOpenChange={setAddCandidatesOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Candidates</DialogTitle>
            <DialogDescription>
              Paste CSV data (Name, Email per line) to bulk-add candidates to this role
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label>CSV Data (Name, Email per line)</Label>
              <Textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={"Ahmed Hassan, ahmed@company.com\nFatima Ali, fatima@company.com\nMohamed Nour, mohamed@company.com"}
                rows={8}
                className="font-mono text-sm"
              />
              <p className="text-xs text-slate-400 mt-1">
                {csvText.trim() ? `${csvText.trim().split("\n").filter(l => l.includes(",")).length} candidates detected` : "Paste comma-separated names and emails"}
              </p>
            </div>
            <Button
              className="w-full bg-gradient-to-r from-teal-600 to-emerald-600"
              onClick={() => addCandidatesMutation.mutate()}
              disabled={!csvText.trim() || addCandidatesMutation.isPending}
            >
              {addCandidatesMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
              Import Candidates
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={approvalOpen} onOpenChange={setApprovalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Make Decision</DialogTitle>
            <DialogDescription>Record your hiring decision for this candidate</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label>Decision</Label>
              <Select value={approvalDecision} onValueChange={setApprovalDecision}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="interview">Recommend for Interview</SelectItem>
                  <SelectItem value="final_interview">Recommend for Final Interview</SelectItem>
                  <SelectItem value="approve">Approve for Hire</SelectItem>
                  <SelectItem value="hold">Hold / Escalate</SelectItem>
                  <SelectItem value="reject">Reject</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Comments</Label>
              <Textarea
                value={approvalComments}
                onChange={(e) => setApprovalComments(e.target.value)}
                placeholder="Add your reasoning and evidence for this decision..."
                rows={4}
              />
            </div>
            <Button
              className="w-full bg-gradient-to-r from-teal-600 to-emerald-600"
              onClick={() => approveMutation.mutate()}
              disabled={approveMutation.isPending}
            >
              {approveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Submit Decision
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
