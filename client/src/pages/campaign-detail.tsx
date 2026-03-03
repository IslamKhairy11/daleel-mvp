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
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
  DropdownMenuTrigger, DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Plus, Loader2, Briefcase, Target, Brain, Users, FileCheck,
  ChevronLeft, Calendar, MapPin, Building2, Layers, CheckCircle2,
  XCircle, Clock, Filter, Zap, Shield, ClipboardList,
  TrendingUp, AlertTriangle, Eye, Download, Play, UserPlus,
  Upload, MessageSquare, ArrowRight, BarChart3, ThumbsUp, ThumbsDown,
  Pause, MoreHorizontal, Settings, FileText, Pencil, Trash2,
  Link2, Copy, Check, ChevronDown, ChevronUp, UserCheck, Hand,
  History, Activity, Search, Sparkles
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
  const [roleDescription, setRoleDescription] = useState("");
  const [roleExpMin, setRoleExpMin] = useState(0);
  const [roleExpMax, setRoleExpMax] = useState(99);
  const [roleHiresNeeded, setRoleHiresNeeded] = useState(1);
  const [roleAssessmentDepth, setRoleAssessmentDepth] = useState("standard");
  const [roleSkills, setRoleSkills] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editDiscipline, setEditDiscipline] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editExpMin, setEditExpMin] = useState(0);
  const [editExpMax, setEditExpMax] = useState(99);
  const [editHiresNeeded, setEditHiresNeeded] = useState(1);
  const [editAssessmentDepth, setEditAssessmentDepth] = useState("standard");
  const [editSkills, setEditSkills] = useState("");
  const [editStatus, setEditStatus] = useState("active");
  const [generatingDesc, setGeneratingDesc] = useState(false);
  const [generatingEditDesc, setGeneratingEditDesc] = useState(false);
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [expandedRoleId, setExpandedRoleId] = useState<string | null>(null);
  const [governanceFilter, setGovernanceFilter] = useState<string>("all");
  const [candidateDetailOpen, setCandidateDetailOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
  const [candidateProfile, setCandidateProfile] = useState<any>(null);
  const [candidateJustification, setCandidateJustification] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingJustification, setLoadingJustification] = useState(false);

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

  const { data: auditLog } = useQuery<any[]>({
    queryKey: ["/api/campaigns", campaignId, "audit"],
    queryFn: async () => {
      const res = await fetch(`/api/campaigns/${campaignId}/audit`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("daleel_token")}` },
      });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!campaign,
  });

  const stageMutation = useMutation({
    mutationFn: async ({ ccId, stage, notes }: { ccId: string; stage: string; notes?: string }) => {
      const res = await apiRequest("PUT", `/api/campaigns/${campaignId}/candidates/${ccId}/stage`, {
        stage,
        notes: notes || undefined,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "roles"] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "audit"] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "approvals"] });
      toast({ title: "Candidate stage updated" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const quickDecisionMutation = useMutation({
    mutationFn: async ({ ccId, decision, comments }: { ccId: string; decision: string; comments?: string }) => {
      const res = await apiRequest("POST", `/api/campaigns/${campaignId}/candidates/${ccId}/approve`, {
        decision,
        comments: comments || `Quick action: ${decision}`,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "roles"] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "approvals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "audit"] });
      toast({ title: "Decision recorded" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const getNextStage = (currentStage: string) => {
    const order = ["sourced", "cv_parsed", "screened", "assessed", "scored", "shortlisted", "approved"];
    const idx = order.indexOf(currentStage);
    return idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
  };

  const addRoleMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/campaigns/${campaignId}/roles`, {
        title: roleTitle,
        description: roleDescription || undefined,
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
      setRoleTitle(""); setRoleDiscipline(""); setRoleSkills(""); setRoleDescription("");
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
        description: editDescription || undefined,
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
    setEditDescription(role.description || "");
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
        const lines = csvText.trim().split("\n").map(l => l.trim()).filter(l => l);
        let hasHeader = false;
        const firstLine = lines[0]?.toLowerCase() || "";
        if (firstLine.includes("name") && firstLine.includes("email")) {
          hasHeader = true;
        }
        const dataLines = hasHeader ? lines.slice(1) : lines;
        for (const line of dataLines) {
          const delimiter = line.includes("\t") ? "\t" : line.includes(";") ? ";" : ",";
          const parts = line.split(delimiter).map(s => s.trim().replace(/^["']|["']$/g, ""));
          if (parts.length >= 2) {
            const name = parts[0];
            const email = parts.find(p => p.includes("@")) || parts[1];
            const phone = parts.length > 2 ? parts.find((p, i) => i > 0 && !p.includes("@")) || "" : "";
            if (name && email && email.includes("@")) {
              csvData.push({ name, email: email.toLowerCase(), phone: phone || "" });
            }
          }
        }
      }

      if (csvData.length === 0) throw new Error("No valid candidates found. Each line needs at least a name and email.");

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
      const link = `${window.location.origin}/refer/${data.slug || data.token}`;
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

  const openCandidateDetail = async (cc: any) => {
    setSelectedCandidate(cc);
    setCandidateDetailOpen(true);
    setCandidateProfile(null);
    setCandidateJustification(null);

    setLoadingProfile(true);
    try {
      const res = await fetch(`/api/candidates/${cc.candidate_id}/profile`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("daleel_token")}` },
      });
      if (res.ok) setCandidateProfile(await res.json());
    } catch {}
    setLoadingProfile(false);

    try {
      const res = await fetch(`/api/candidates/${cc.candidate_id}/justification`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("daleel_token")}` },
      });
      if (res.ok) setCandidateJustification(await res.json());
    } catch {}
  };

  const scoreCandidateMutation = useMutation({
    mutationFn: async (candidateId: string) => {
      const res = await apiRequest("POST", `/api/candidates/${candidateId}/score`);
      return res.json();
    },
    onSuccess: (data, candidateId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "roles"] });
      setCandidateJustification(data);
      toast({ title: "AI scoring complete" });
    },
    onError: (e: Error) => {
      toast({ title: "Scoring failed", description: e.message, variant: "destructive" });
    },
  });

  const syncCandidatesMutation = useMutation({
    mutationFn: async (roleId: string) => {
      const res = await apiRequest("POST", `/api/campaigns/${campaignId}/roles/${roleId}/sync-candidates`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "roles"] });
      toast({ title: data.synced > 0 ? `Synced ${data.synced} candidates from ${data.total_found} applicants` : `All ${data.total_found} candidates already in pipeline` });
    },
    onError: (e: Error) => {
      toast({ title: "Sync failed", description: e.message, variant: "destructive" });
    },
  });

  const deleteCandidateMutation = useMutation({
    mutationFn: async (candidateId: string) => {
      const res = await apiRequest("DELETE", `/api/candidates/${candidateId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "roles"] });
      toast({ title: "Candidate deleted" });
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

  const exportCsvMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/campaigns/${campaignId}/export-csv`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("daleel_token")}` },
      });
      if (!res.ok) throw new Error("CSV export failed");
      return res.blob();
    },
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `campaign-${campaign?.name || "export"}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "CSV exported" });
    },
  });

  const bulkUploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const roleId = selectedRoleId || roles[0]?.id;
      if (!roleId) throw new Error("Select a role first");
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/campaigns/${campaignId}/roles/${roleId}/bulk-upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("daleel_token")}` },
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", campaignId, "roles"] });
      toast({ title: `Uploaded: ${data.added} added, ${data.skipped} skipped` });
      setAddCandidatesOpen(false);
    },
    onError: (e: Error) => {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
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
                <Download className="w-4 h-4 mr-1" /> JSON
              </Button>
              <Button size="sm" variant="outline" onClick={() => exportCsvMutation.mutate()}>
                <Download className="w-4 h-4 mr-1" /> CSV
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
                        roles.map((role: any) => {
                          const isExpanded = expandedRoleId === role.id;
                          const skillsArr = (() => {
                            const s = role.skills_required;
                            if (Array.isArray(s)) return s;
                            if (typeof s === "string") { try { return JSON.parse(s); } catch { return []; } }
                            return [];
                          })();
                          return (
                          <div key={role.id}>
                            <div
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
                                  <button
                                    className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-indigo-600 transition-colors"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setExpandedRoleId(isExpanded ? null : role.id);
                                    }}
                                    title={isExpanded ? "Collapse details" : "Expand details"}
                                  >
                                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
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
                            {isExpanded && (
                              <div className="mx-1 mb-2 p-3 bg-white border border-slate-200 rounded-lg text-xs space-y-3">
                                <div>
                                  <p className="font-semibold text-slate-700 mb-1.5">Role Details</p>
                                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                                    <div className="bg-slate-50 rounded p-2">
                                      <p className="text-slate-400">Experience</p>
                                      <p className="font-medium text-slate-700">{role.experience_min}-{role.experience_max} years</p>
                                    </div>
                                    <div className="bg-slate-50 rounded p-2">
                                      <p className="text-slate-400">Hires Needed</p>
                                      <p className="font-medium text-slate-700">{role.hires_needed}</p>
                                    </div>
                                    <div className="bg-slate-50 rounded p-2">
                                      <p className="text-slate-400">Assessment</p>
                                      <p className="font-medium text-slate-700 capitalize">{role.assessment_depth}</p>
                                    </div>
                                    <div className="bg-slate-50 rounded p-2">
                                      <p className="text-slate-400">Status</p>
                                      <p className="font-medium text-slate-700 capitalize">{role.status || "active"}</p>
                                    </div>
                                  </div>
                                </div>
                                {skillsArr.length > 0 && (
                                  <div>
                                    <p className="font-semibold text-slate-700 mb-1.5">Required Skills</p>
                                    <div className="flex flex-wrap gap-1">
                                      {skillsArr.map((skill: string, i: number) => (
                                        <Badge key={i} variant="outline" className="text-[10px] border-indigo-200 text-indigo-600">{skill}</Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                <div>
                                  <p className="font-semibold text-slate-700 mb-1.5">Pipeline Summary</p>
                                  <div className="flex flex-wrap gap-1.5">
                                    <Badge className="text-[10px] bg-slate-100 text-slate-600 border-0">
                                      {role.candidate_count || 0} total
                                    </Badge>
                                    {role.screening_passed > 0 && (
                                      <Badge className="text-[10px] bg-green-100 text-green-700 border-0">
                                        {role.screening_passed} passed
                                      </Badge>
                                    )}
                                    {role.shortlisted_count > 0 && (
                                      <Badge className="text-[10px] bg-emerald-100 text-emerald-700 border-0">
                                        {role.shortlisted_count} shortlisted
                                      </Badge>
                                    )}
                                    {role.screening_rejected > 0 && (
                                      <Badge className="text-[10px] bg-red-100 text-red-700 border-0">
                                        {role.screening_rejected} rejected
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                          );
                        })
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
                          {activeRoleId && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-xs"
                              onClick={() => syncCandidatesMutation.mutate(activeRoleId)}
                              disabled={syncCandidatesMutation.isPending}
                              title="Sync candidates who applied via assessment link"
                            >
                              {syncCandidatesMutation.isPending ? (
                                <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                              ) : (
                                <Activity className="w-3.5 h-3.5 mr-1" />
                              )}
                              Sync
                            </Button>
                          )}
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
                                      <div
                                        className="cursor-pointer group"
                                        onClick={() => openCandidateDetail(cc)}
                                      >
                                        <p className="text-sm font-medium text-slate-900 group-hover:text-teal-700 transition-colors">{cc.name}</p>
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
                                        <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                                              <MoreHorizontal className="w-3.5 h-3.5" />
                                            </Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent align="end" className="w-52">
                                            <DropdownMenuItem
                                              onClick={() => openCandidateDetail(cc)}
                                              className="text-xs"
                                            >
                                              <FileText className="w-3.5 h-3.5 mr-2 text-teal-500" />
                                              View Full Profile
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                              onClick={() => scoreCandidateMutation.mutate(cc.candidate_id)}
                                              disabled={scoreCandidateMutation.isPending}
                                              className="text-xs"
                                            >
                                              {scoreCandidateMutation.isPending ? (
                                                <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin text-purple-500" />
                                              ) : (
                                                <Brain className="w-3.5 h-3.5 mr-2 text-purple-500" />
                                              )}
                                              AI Score & Analyze
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuLabel className="text-xs text-slate-400">Hiring Actions</DropdownMenuLabel>
                                            {(() => {
                                              const nextStage = getNextStage(cc.stage);
                                              const nextStageInfo = nextStage ? STAGES.find(s => s.key === nextStage) : null;
                                              return nextStage ? (
                                                <DropdownMenuItem
                                                  onClick={() => stageMutation.mutate({ ccId: cc.id, stage: nextStage })}
                                                  className="text-xs"
                                                >
                                                  <ArrowRight className="w-3.5 h-3.5 mr-2 text-blue-500" />
                                                  Advance to {nextStageInfo?.label || nextStage}
                                                </DropdownMenuItem>
                                              ) : null;
                                            })()}
                                            {cc.stage !== "shortlisted" && cc.stage !== "approved" && cc.stage !== "rejected" && (
                                              <DropdownMenuItem
                                                onClick={() => quickDecisionMutation.mutate({ ccId: cc.id, decision: "interview" })}
                                                className="text-xs"
                                              >
                                                <UserCheck className="w-3.5 h-3.5 mr-2 text-emerald-500" />
                                                Shortlist for Interview
                                              </DropdownMenuItem>
                                            )}
                                            {cc.stage !== "approved" && (
                                              <DropdownMenuItem
                                                onClick={() => quickDecisionMutation.mutate({ ccId: cc.id, decision: "approve" })}
                                                className="text-xs"
                                              >
                                                <CheckCircle2 className="w-3.5 h-3.5 mr-2 text-green-500" />
                                                Approve for Hire
                                              </DropdownMenuItem>
                                            )}
                                            <DropdownMenuItem
                                              onClick={() => quickDecisionMutation.mutate({ ccId: cc.id, decision: "hold" })}
                                              className="text-xs"
                                            >
                                              <Hand className="w-3.5 h-3.5 mr-2 text-amber-500" />
                                              Put on Hold
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                              onClick={() => {
                                                setApprovalCcId(cc.id);
                                                setApprovalOpen(true);
                                              }}
                                              className="text-xs"
                                            >
                                              <ClipboardList className="w-3.5 h-3.5 mr-2 text-indigo-500" />
                                              Detailed Decision...
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            {cc.stage !== "rejected" && (
                                              <DropdownMenuItem
                                                onClick={() => quickDecisionMutation.mutate({ ccId: cc.id, decision: "reject" })}
                                                className="text-xs text-red-600 focus:text-red-600"
                                              >
                                                <XCircle className="w-3.5 h-3.5 mr-2" />
                                                Reject Candidate
                                              </DropdownMenuItem>
                                            )}
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                              onClick={() => {
                                                if (window.confirm("Are you sure you want to permanently delete this candidate? This cannot be undone.")) {
                                                  deleteCandidateMutation.mutate(cc.candidate_id);
                                                }
                                              }}
                                              className="text-xs text-red-600 focus:text-red-600"
                                            >
                                              <Trash2 className="w-3.5 h-3.5 mr-2" />
                                              Delete Candidate
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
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
              <div className="space-y-4">
                {(() => {
                  const decisionCounts = {
                    interview: approvals?.filter(a => a.decision === "interview" || a.decision === "final_interview").length || 0,
                    approve: approvals?.filter(a => a.decision === "approve").length || 0,
                    hold: approvals?.filter(a => a.decision === "hold").length || 0,
                    reject: approvals?.filter(a => a.decision === "reject").length || 0,
                  };
                  const totalDecisions = (approvals?.length || 0);
                  return (
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      <Card className="border-0 shadow-sm">
                        <CardContent className="p-3 text-center">
                          <p className="text-2xl font-bold text-slate-900">{totalDecisions}</p>
                          <p className="text-[10px] font-medium text-slate-400 uppercase">Total Decisions</p>
                        </CardContent>
                      </Card>
                      <Card className="border-0 shadow-sm bg-green-50">
                        <CardContent className="p-3 text-center">
                          <p className="text-2xl font-bold text-green-700">{decisionCounts.interview}</p>
                          <p className="text-[10px] font-medium text-green-600 uppercase">Interviews</p>
                        </CardContent>
                      </Card>
                      <Card className="border-0 shadow-sm bg-emerald-50">
                        <CardContent className="p-3 text-center">
                          <p className="text-2xl font-bold text-emerald-700">{decisionCounts.approve}</p>
                          <p className="text-[10px] font-medium text-emerald-600 uppercase">Approved</p>
                        </CardContent>
                      </Card>
                      <Card className="border-0 shadow-sm bg-amber-50">
                        <CardContent className="p-3 text-center">
                          <p className="text-2xl font-bold text-amber-700">{decisionCounts.hold}</p>
                          <p className="text-[10px] font-medium text-amber-600 uppercase">On Hold</p>
                        </CardContent>
                      </Card>
                      <Card className="border-0 shadow-sm bg-red-50">
                        <CardContent className="p-3 text-center">
                          <p className="text-2xl font-bold text-red-700">{decisionCounts.reject}</p>
                          <p className="text-[10px] font-medium text-red-600 uppercase">Rejected</p>
                        </CardContent>
                      </Card>
                    </div>
                  );
                })()}

                <Card className="border-0 shadow-md">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base">Decision History</CardTitle>
                        <CardDescription className="text-xs">All hiring decisions with timestamp and evidence</CardDescription>
                      </div>
                      <Select value={governanceFilter} onValueChange={setGovernanceFilter}>
                        <SelectTrigger className="h-8 text-xs w-36">
                          <SelectValue placeholder="All decisions" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Decisions</SelectItem>
                          <SelectItem value="interview">Interview</SelectItem>
                          <SelectItem value="approve">Approved</SelectItem>
                          <SelectItem value="hold">On Hold</SelectItem>
                          <SelectItem value="reject">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {!approvals?.length ? (
                      <div className="text-center py-12">
                        <Shield className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-500">No decisions recorded yet</p>
                        <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                          When reviewers take hiring actions on candidates (shortlist, approve, reject, hold), 
                          each decision is logged here with the reviewer's name, timestamp, reasoning, and 
                          any stage changes. This creates a complete audit trail for compliance and accountability.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {approvals
                          .filter((a: any) => governanceFilter === "all" || a.decision === governanceFilter || 
                            (governanceFilter === "interview" && (a.decision === "interview" || a.decision === "final_interview")))
                          .map((a: any) => {
                            const roleInfo = roles.find((r: any) => r.id === a.campaign_role_id);
                            return (
                              <div key={a.id} className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100">
                                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                                  a.decision === "interview" || a.decision === "final_interview" || a.decision === "approve" ? "bg-green-100" :
                                  a.decision === "reject" ? "bg-red-100" :
                                  a.decision === "hold" ? "bg-amber-100" : "bg-slate-100"
                                }`}>
                                  {a.decision === "interview" || a.decision === "final_interview" ? <UserCheck className="w-4 h-4 text-green-600" /> :
                                   a.decision === "approve" ? <ThumbsUp className="w-4 h-4 text-green-600" /> :
                                   a.decision === "reject" ? <ThumbsDown className="w-4 h-4 text-red-600" /> :
                                   <Hand className="w-4 h-4 text-amber-600" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-medium text-slate-900">{a.decided_by_name}</span>
                                    <Badge className={`text-[10px] border-0 ${
                                      a.decision === "interview" || a.decision === "final_interview" ? "bg-blue-100 text-blue-700" :
                                      a.decision === "approve" ? "bg-green-100 text-green-700" :
                                      a.decision === "reject" ? "bg-red-100 text-red-700" :
                                      "bg-amber-100 text-amber-700"
                                    }`}>
                                      {a.decision === "interview" ? "Interview" :
                                       a.decision === "final_interview" ? "Final Interview" :
                                       a.decision === "approve" ? "Approved" :
                                       a.decision === "reject" ? "Rejected" : "On Hold"}
                                    </Badge>
                                    <span className="text-xs text-slate-500">
                                      <ArrowRight className="w-3 h-3 inline mr-0.5" />
                                      {a.candidate_name}
                                    </span>
                                    {roleInfo && (
                                      <Badge variant="outline" className="text-[10px] border-slate-200 text-slate-500">
                                        {roleInfo.title}
                                      </Badge>
                                    )}
                                  </div>
                                  {a.comments && (
                                    <div className="mt-2 bg-white rounded-lg p-2.5 border border-slate-100">
                                      <p className="text-xs text-slate-600 italic">"{a.comments}"</p>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400">
                                    <span className="flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      {new Date(a.created_at).toLocaleString()}
                                    </span>
                                    {a.previous_decision && (
                                      <span className="flex items-center gap-1">
                                        <History className="w-3 h-3" />
                                        Changed from: <Badge className="text-[9px] border-0 bg-slate-200 text-slate-600 ml-0.5">{a.previous_decision}</Badge>
                                      </span>
                                    )}
                                    <span className="text-slate-300">|</span>
                                    <span>{a.decided_by_email}</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-0 shadow-md">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-indigo-500" />
                      <CardTitle className="text-base">Activity Log</CardTitle>
                    </div>
                    <CardDescription className="text-xs">Complete audit trail of all campaign actions</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {!auditLog?.length ? (
                      <div className="text-center py-8">
                        <Activity className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm text-slate-400">No activity recorded yet</p>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[400px] overflow-y-auto">
                        {auditLog.map((log: any) => {
                          const meta = typeof log.metadata === "string" ? (() => { try { return JSON.parse(log.metadata); } catch { return {}; } })() : (log.metadata || {});
                          const actionLabel: Record<string, string> = {
                            created: "Created campaign",
                            updated: "Updated campaign",
                            role_added: "Added role",
                            role_deleted: "Deleted role",
                            candidates_added: "Added candidates",
                            stage_changed: "Changed stage",
                            decision_made: "Made decision",
                            screening_run: "Ran screening",
                            bulk_scoring: "Ran bulk scoring",
                            auto_shortlist: "Auto-shortlisted",
                            workflow_updated: "Updated workflow",
                          };
                          return (
                            <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0">
                              <div className="w-7 h-7 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                                <Activity className="w-3.5 h-3.5 text-indigo-400" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-medium text-slate-700">{log.actor_name || "System"}</span>
                                  <span className="text-xs text-slate-500">{actionLabel[log.action] || log.action}</span>
                                  {meta.title && <Badge variant="outline" className="text-[10px]">{meta.title}</Badge>}
                                  {meta.decision && <Badge className={`text-[10px] border-0 ${
                                    meta.decision === "approve" || meta.decision === "interview" ? "bg-green-100 text-green-700" :
                                    meta.decision === "reject" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                                  }`}>{meta.decision}</Badge>}
                                  {meta.from && meta.to && (
                                    <span className="text-[10px] text-slate-400">
                                      {meta.from} → {meta.to}
                                    </span>
                                  )}
                                  {meta.count != null && <span className="text-[10px] text-slate-400">({meta.count} candidates)</span>}
                                  {meta.scored != null && <span className="text-[10px] text-slate-400">({meta.scored} scored)</span>}
                                  {meta.shortlisted != null && <span className="text-[10px] text-slate-400">({meta.shortlisted} shortlisted)</span>}
                                  {meta.passed != null && (
                                    <span className="text-[10px] text-slate-400">
                                      ({meta.passed} passed, {meta.rejected} rejected)
                                    </span>
                                  )}
                                </div>
                                {meta.comments && <p className="text-[11px] text-slate-500 mt-0.5 italic">"{meta.comments}"</p>}
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                  {new Date(log.created_at).toLocaleString()}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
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
          <div className="space-y-4 mt-2 max-h-[70vh] overflow-y-auto pr-1">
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
                    <SelectItem value="software">Software Engineering</SelectItem>
                    <SelectItem value="data_science">Data Science / AI</SelectItem>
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
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label>Job Description</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs text-teal-600 hover:text-teal-700 h-7 px-2"
                  disabled={!roleTitle.trim() || generatingDesc}
                  onClick={async () => {
                    setGeneratingDesc(true);
                    try {
                      const res = await apiRequest("POST", "/api/campaigns/generate-role-description", {
                        title: roleTitle,
                        discipline: roleDiscipline || undefined,
                        skills: roleSkills.split(",").map(s => s.trim()).filter(Boolean),
                        experience_min: roleExpMin,
                        experience_max: roleExpMax,
                      });
                      const data = await res.json();
                      if (data.description) setRoleDescription(data.description);
                    } catch (e: any) {
                      toast({ title: "Generation failed", description: e.message, variant: "destructive" });
                    } finally {
                      setGeneratingDesc(false);
                    }
                  }}
                >
                  {generatingDesc ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1" />}
                  {generatingDesc ? "Generating..." : "AI Generate"}
                </Button>
              </div>
              <Textarea
                value={roleDescription}
                onChange={(e) => setRoleDescription(e.target.value)}
                placeholder="Describe the role responsibilities, technical requirements, and expected deliverables. This helps AI generate more relevant assessment questions."
                rows={4}
                className="text-sm"
              />
              <p className="text-xs text-slate-400 mt-1">This description tailors the assessment questions to the role</p>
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
          <div className="space-y-4 mt-2 max-h-[70vh] overflow-y-auto pr-1">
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
                    <SelectItem value="software">Software Engineering</SelectItem>
                    <SelectItem value="data_science">Data Science / AI</SelectItem>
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
              <div className="flex items-center justify-between mb-1">
                <Label>Job Description</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs text-teal-600 hover:text-teal-700 h-7 px-2"
                  disabled={!editTitle.trim() || generatingEditDesc}
                  onClick={async () => {
                    setGeneratingEditDesc(true);
                    try {
                      const res = await apiRequest("POST", "/api/campaigns/generate-role-description", {
                        title: editTitle,
                        discipline: editDiscipline || undefined,
                        skills: editSkills.split(",").map(s => s.trim()).filter(Boolean),
                        experience_min: editExpMin,
                        experience_max: editExpMax,
                      });
                      const data = await res.json();
                      if (data.description) setEditDescription(data.description);
                    } catch (e: any) {
                      toast({ title: "Generation failed", description: e.message, variant: "destructive" });
                    } finally {
                      setGeneratingEditDesc(false);
                    }
                  }}
                >
                  {generatingEditDesc ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1" />}
                  {generatingEditDesc ? "Generating..." : "AI Generate"}
                </Button>
              </div>
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Describe the role responsibilities, technical requirements, and expected deliverables."
                rows={4}
                className="text-sm"
              />
              <p className="text-xs text-slate-400 mt-1">This description tailors the assessment questions to the role</p>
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
              Upload a CSV file or paste data to bulk-add candidates
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="border-2 border-dashed border-slate-200 rounded-lg p-4 text-center hover:border-teal-400 transition-colors">
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700 mb-1">Upload CSV File</p>
              <p className="text-xs text-slate-400 mb-3">Columns: name, email, phone</p>
              <Input
                type="file"
                accept=".csv"
                className="max-w-xs mx-auto"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) bulkUploadMutation.mutate(file);
                }}
              />
              {bulkUploadMutation.isPending && (
                <div className="flex items-center justify-center mt-2 text-teal-600">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...
                </div>
              )}
            </div>
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-200" /></div>
              <div className="relative flex justify-center text-xs"><span className="bg-white px-2 text-slate-400">or paste data</span></div>
            </div>
            <div>
              <Label>CSV Data (Name, Email per line)</Label>
              <Textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={"Ahmed Hassan, ahmed@company.com\nFatima Ali, fatima@company.com\nMohamed Nour, mohamed@company.com"}
                rows={6}
                className="font-mono text-sm"
              />
              <p className="text-xs text-slate-400 mt-1">
                {csvText.trim() ? (() => {
                  const lines = csvText.trim().split("\n").map(l => l.trim()).filter(l => l);
                  const firstLine = lines[0]?.toLowerCase() || "";
                  const hasHeader = firstLine.includes("name") && firstLine.includes("email");
                  const dataLines = hasHeader ? lines.slice(1) : lines;
                  const count = dataLines.filter(l => l.includes(",") || l.includes("\t") || l.includes(";")).length;
                  return `${count} candidate${count !== 1 ? "s" : ""} detected`;
                })() : "Paste comma-separated names and emails"}
              </p>
            </div>
            <Button
              className="w-full bg-gradient-to-r from-teal-600 to-emerald-600"
              onClick={() => addCandidatesMutation.mutate()}
              disabled={!csvText.trim() || addCandidatesMutation.isPending}
            >
              {addCandidatesMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
              Import from Text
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

      <Dialog open={candidateDetailOpen} onOpenChange={setCandidateDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-emerald-500 flex items-center justify-center text-white text-lg font-bold">
                {selectedCandidate?.name?.charAt(0)?.toUpperCase() || "?"}
              </div>
              <div>
                <p className="text-lg font-semibold">{selectedCandidate?.name}</p>
                <p className="text-sm font-normal text-slate-500">{selectedCandidate?.email}</p>
              </div>
            </DialogTitle>
            <DialogDescription className="sr-only">Candidate detail view</DialogDescription>
          </DialogHeader>

          {selectedCandidate && (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-slate-50 rounded-lg p-3 text-center">
                  <p className="text-[10px] font-medium text-slate-400 uppercase mb-1">Stage</p>
                  {(() => {
                    const si = STAGES.find(s => s.key === selectedCandidate.stage);
                    return (
                      <Badge className={`text-xs ${si?.bgLight || "bg-slate-100"} ${si?.textColor || "text-slate-600"} border-0`}>
                        {si?.label || selectedCandidate.stage}
                      </Badge>
                    );
                  })()}
                </div>
                <div className="bg-slate-50 rounded-lg p-3 text-center">
                  <p className="text-[10px] font-medium text-slate-400 uppercase mb-1">Experience</p>
                  <p className="text-lg font-bold text-slate-900">
                    {selectedCandidate.years_experience != null ? `${Number(selectedCandidate.years_experience).toFixed(0)}y` : "--"}
                  </p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3 text-center">
                  <p className="text-[10px] font-medium text-slate-400 uppercase mb-1">Technical</p>
                  <p className="text-lg font-bold text-slate-900">
                    {selectedCandidate.technical_score != null ? Number(selectedCandidate.technical_score).toFixed(0) : "--"}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-teal-50 to-emerald-50 rounded-lg p-3 text-center">
                  <p className="text-[10px] font-medium text-teal-600 uppercase mb-1">Overall Score</p>
                  <p className="text-lg font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                    {selectedCandidate.final_potential_score != null ? Number(selectedCandidate.final_potential_score).toFixed(1) : "--"}
                  </p>
                </div>
              </div>

              {loadingProfile ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : candidateProfile && (
                <Card className="border border-slate-100 shadow-sm">
                  <CardHeader className="py-3 px-4">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-slate-400" />
                      Profile & Skills
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-3">
                    {(candidateProfile.last_position || candidateProfile.last_employer) && (
                      <div>
                        <p className="text-xs text-slate-400 mb-1">Current/Last Role</p>
                        <p className="text-sm font-medium text-slate-900">
                          {candidateProfile.last_position}{candidateProfile.last_employer ? ` at ${candidateProfile.last_employer}` : ""}
                        </p>
                      </div>
                    )}
                    {(() => {
                      const skills = candidateProfile.skills_json || selectedCandidate.skills_json;
                      const parsed = typeof skills === "string" ? (() => { try { return JSON.parse(skills); } catch { return []; } })() : (skills || []);
                      return parsed.length > 0 ? (
                        <div>
                          <p className="text-xs text-slate-400 mb-1.5">Skills</p>
                          <div className="flex flex-wrap gap-1.5">
                            {parsed.slice(0, 20).map((s: string, i: number) => (
                              <Badge key={i} variant="secondary" className="text-[10px] bg-teal-50 text-teal-700 border-teal-200">
                                {s}
                              </Badge>
                            ))}
                            {parsed.length > 20 && (
                              <Badge variant="outline" className="text-[10px]">+{parsed.length - 20} more</Badge>
                            )}
                          </div>
                        </div>
                      ) : null;
                    })()}
                    {(() => {
                      const tools = candidateProfile.tools_json || selectedCandidate.tools_json;
                      const parsed = typeof tools === "string" ? (() => { try { return JSON.parse(tools); } catch { return []; } })() : (tools || []);
                      return parsed.length > 0 ? (
                        <div>
                          <p className="text-xs text-slate-400 mb-1.5">Tools & Software</p>
                          <div className="flex flex-wrap gap-1.5">
                            {parsed.slice(0, 15).map((t: string, i: number) => (
                              <Badge key={i} variant="secondary" className="text-[10px] bg-indigo-50 text-indigo-700 border-indigo-200">
                                {t}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ) : null;
                    })()}
                  </CardContent>
                </Card>
              )}

              {candidateJustification && (
                <Card className="border border-slate-100 shadow-sm">
                  <CardHeader className="py-3 px-4">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Brain className="w-4 h-4 text-purple-500" />
                      AI Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-3">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {[
                        { label: "Technical", value: candidateJustification.technical_score, color: "text-blue-600" },
                        { label: "Cognitive", value: candidateJustification.cognitive_score, color: "text-purple-600" },
                        { label: "Behavioral", value: candidateJustification.behavioral_alignment, color: "text-amber-600" },
                        { label: "Experience", value: candidateJustification.experience_depth, color: "text-emerald-600" },
                      ].map((dim, i) => (
                        <div key={i} className="text-center bg-slate-50 rounded-lg p-2">
                          <p className="text-[10px] text-slate-400 uppercase">{dim.label}</p>
                          <p className={`text-sm font-bold ${dim.color}`}>
                            {dim.value != null ? Number(dim.value).toFixed(1) : "--"}
                          </p>
                        </div>
                      ))}
                    </div>
                    {(() => {
                      const j = candidateJustification.justification_json;
                      const parsed = typeof j === "string" ? (() => { try { return JSON.parse(j); } catch { return null; } })() : j;
                      if (!parsed) return null;
                      return (
                        <div className="space-y-2">
                          {parsed.summary && (
                            <div>
                              <p className="text-xs font-medium text-slate-500 mb-1">Summary</p>
                              <p className="text-sm text-slate-700 leading-relaxed">{parsed.summary}</p>
                            </div>
                          )}
                          {parsed.strengths && parsed.strengths.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-emerald-600 mb-1">Strengths</p>
                              <ul className="space-y-1">
                                {parsed.strengths.map((s: string, i: number) => (
                                  <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-500 mt-0.5 shrink-0" />
                                    {s}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {parsed.gaps && parsed.gaps.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-amber-600 mb-1">Areas for Development</p>
                              <ul className="space-y-1">
                                {parsed.gaps.map((g: string, i: number) => (
                                  <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                                    <AlertTriangle className="w-3 h-3 text-amber-500 mt-0.5 shrink-0" />
                                    {g}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {parsed.recommendation && (
                            <div className="bg-gradient-to-r from-teal-50 to-emerald-50 rounded-lg p-3">
                              <p className="text-xs font-medium text-teal-700 mb-1">Recommendation</p>
                              <p className="text-sm text-teal-800">{parsed.recommendation}</p>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              )}

              <div className="flex gap-2 pt-2">
                <Button
                  className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
                  onClick={() => {
                    if (selectedCandidate) scoreCandidateMutation.mutate(selectedCandidate.candidate_id);
                  }}
                  disabled={scoreCandidateMutation.isPending}
                >
                  {scoreCandidateMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Brain className="w-4 h-4 mr-2" />
                  )}
                  {candidateJustification ? "Re-run AI Analysis" : "Run AI Analysis"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (selectedCandidate) setLocation(`/employer/candidates/${selectedCandidate.candidate_id}`);
                  }}
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Full View
                </Button>
              </div>

              {selectedCandidate.screening_decision && (
                <div className={`rounded-lg p-3 ${
                  selectedCandidate.screening_decision === "pass" ? "bg-green-50 border border-green-200" :
                  selectedCandidate.screening_decision === "conditional" ? "bg-amber-50 border border-amber-200" :
                  "bg-red-50 border border-red-200"
                }`}>
                  <p className={`text-xs font-medium mb-1 ${
                    selectedCandidate.screening_decision === 'pass' ? 'text-green-700' :
                    selectedCandidate.screening_decision === 'conditional' ? 'text-amber-700' :
                    'text-red-700'
                  }`}>
                    Screening: <span className="capitalize">{selectedCandidate.screening_decision}</span>
                  </p>
                  {selectedCandidate.screening_notes && (
                    <p className="text-xs text-slate-600">{selectedCandidate.screening_notes}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
