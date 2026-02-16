import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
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
  BarChart3, Plus, Loader2, Briefcase, Target, Brain, Users, FileCheck,
  ChevronRight, Calendar, MapPin, Building2, Layers, CheckCircle2,
  XCircle, Clock, ArrowRight, Filter, Zap, Shield, ClipboardList,
  TrendingUp, AlertTriangle, Eye, Download
} from "lucide-react";

const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.05, duration: 0.4, ease: "easeOut" },
  }),
};

const PIPELINE_STAGES = [
  { key: "sourced", label: "Sourced", color: "bg-slate-400", icon: Users },
  { key: "cv_parsed", label: "CV Parsed", color: "bg-blue-500", icon: FileCheck },
  { key: "screened", label: "Screened", color: "bg-amber-500", icon: Filter },
  { key: "assessed", label: "Assessed", color: "bg-purple-500", icon: Brain },
  { key: "scored", label: "Scored", color: "bg-indigo-500", icon: Target },
  { key: "shortlisted", label: "Shortlisted", color: "bg-emerald-500", icon: CheckCircle2 },
  { key: "approved", label: "Approved", color: "bg-green-600", icon: Shield },
  { key: "rejected", label: "Rejected", color: "bg-red-500", icon: XCircle },
];

export default function CampaignDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [campaignName, setCampaignName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [location, setLocationVal] = useState("");
  const [businessUnit, setBusinessUnit] = useState("");
  const [deadline, setDeadline] = useState("");

  const { data: campaigns, isLoading } = useQuery<any[]>({
    queryKey: ["/api/campaigns"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/campaigns", {
        name: campaignName,
        project_name: projectName || undefined,
        location: location || undefined,
        business_unit: businessUnit || undefined,
        deadline: deadline || undefined,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      toast({ title: "Campaign created" });
      setCreateDialogOpen(false);
      setCampaignName("");
      setProjectName("");
      setLocationVal("");
      setBusinessUnit("");
      setDeadline("");
      setLocation(`/employer/campaigns/${data.id}`);
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const totalCandidates = useMemo(() =>
    campaigns?.reduce((sum, c) => sum + (c.total_candidates || 0), 0) || 0,
    [campaigns]
  );

  const totalShortlisted = useMemo(() =>
    campaigns?.reduce((sum, c) => sum + (c.shortlisted || 0), 0) || 0,
    [campaigns]
  );

  const totalRoles = useMemo(() =>
    campaigns?.reduce((sum, c) => sum + (c.role_count || 0), 0) || 0,
    [campaigns]
  );

  const activeCampaigns = campaigns?.filter(c => c.status !== "closed")?.length || 0;

  const statusColor = (status: string) => {
    switch (status) {
      case "draft": return "bg-slate-100 text-slate-700";
      case "active": return "bg-emerald-100 text-emerald-700";
      case "paused": return "bg-amber-100 text-amber-700";
      case "closed": return "bg-red-100 text-red-700";
      default: return "bg-slate-100 text-slate-700";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.05 } } }}>
          <motion.div variants={fadeIn} custom={0} className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Hiring Campaigns</h1>
              <p className="text-slate-500 mt-1">Manage enterprise-scale hiring workflows</p>
            </div>
            <Button
              className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-lg shadow-teal-500/20"
              onClick={() => setCreateDialogOpen(true)}
            >
              <Plus className="w-4 h-4 mr-2" /> New Campaign
            </Button>
          </motion.div>

          <motion.div variants={fadeIn} custom={1} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: "Active Campaigns", value: activeCampaigns, icon: Briefcase, gradient: "from-teal-500 to-emerald-500" },
              { label: "Total Roles", value: totalRoles, icon: Layers, gradient: "from-blue-500 to-indigo-500" },
              { label: "Total Candidates", value: totalCandidates, icon: Users, gradient: "from-purple-500 to-violet-500" },
              { label: "Shortlisted", value: totalShortlisted, icon: CheckCircle2, gradient: "from-green-500 to-emerald-500" },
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

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
            </div>
          ) : !campaigns?.length ? (
            <motion.div variants={fadeIn} custom={6}>
              <Card className="border-0 shadow-md">
                <CardContent className="p-16 text-center">
                  <div className="w-20 h-20 bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <Briefcase className="w-10 h-10 text-teal-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">No campaigns yet</h3>
                  <p className="text-slate-500 mb-6 max-w-md mx-auto">
                    Create your first hiring campaign to start screening and assessing candidates at scale.
                  </p>
                  <Button
                    className="bg-gradient-to-r from-teal-600 to-emerald-600"
                    onClick={() => setCreateDialogOpen(true)}
                  >
                    <Plus className="w-4 h-4 mr-2" /> Create Campaign
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {campaigns.map((campaign: any, i: number) => (
                <motion.div key={campaign.id} variants={fadeIn} custom={i + 6}>
                  <Card
                    className="border-0 shadow-md hover:shadow-lg transition-all cursor-pointer group"
                    onClick={() => setLocation(`/employer/campaigns/${campaign.id}`)}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h3 className="text-lg font-semibold text-slate-900 group-hover:text-teal-700 transition-colors">
                              {campaign.name}
                            </h3>
                            <Badge className={`text-xs ${statusColor(campaign.status)}`}>
                              {campaign.status}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-slate-500">
                            {campaign.project_name && (
                              <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> {campaign.project_name}</span>
                            )}
                            {campaign.location && (
                              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {campaign.location}</span>
                            )}
                            {campaign.business_unit && (
                              <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {campaign.business_unit}</span>
                            )}
                            {campaign.deadline && (
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {new Date(campaign.deadline).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-teal-500 transition-colors" />
                      </div>

                      <div className="flex items-center gap-6 text-sm">
                        <div className="flex items-center gap-1.5">
                          <Layers className="w-4 h-4 text-blue-500" />
                          <span className="font-medium text-slate-700">{campaign.role_count || 0}</span>
                          <span className="text-slate-400">roles</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-purple-500" />
                          <span className="font-medium text-slate-700">{campaign.total_candidates || 0}</span>
                          <span className="text-slate-400">candidates</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Filter className="w-4 h-4 text-amber-500" />
                          <span className="font-medium text-slate-700">{campaign.screened || 0}</span>
                          <span className="text-slate-400">screened</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          <span className="font-medium text-slate-700">{campaign.shortlisted || 0}</span>
                          <span className="text-slate-400">shortlisted</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Shield className="w-4 h-4 text-green-600" />
                          <span className="font-medium text-slate-700">{campaign.approved || 0}</span>
                          <span className="text-slate-400">approved</span>
                        </div>
                      </div>

                      {(campaign.total_candidates || 0) > 0 && (
                        <div className="mt-4">
                          <div className="flex h-2 rounded-full overflow-hidden bg-slate-100">
                            {PIPELINE_STAGES.filter(s => s.key !== "rejected").map(stage => {
                              const count = campaign[stage.key] || 0;
                              const pct = (count / campaign.total_candidates) * 100;
                              if (pct === 0) return null;
                              return (
                                <div
                                  key={stage.key}
                                  className={`${stage.color} transition-all`}
                                  style={{ width: `${pct}%` }}
                                  title={`${stage.label}: ${count}`}
                                />
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                        <span>Created by {campaign.creator_name || "Unknown"}</span>
                        <span>·</span>
                        <span>{new Date(campaign.created_at).toLocaleDateString()}</span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Hiring Campaign</DialogTitle>
            <DialogDescription>Set up a new enterprise hiring campaign</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label>Campaign Name *</Label>
              <Input
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="e.g., Q1 2026 Infrastructure Expansion"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Project Name</Label>
                <Input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g., NEOM Bay Phase 2"
                />
              </div>
              <div>
                <Label>Business Unit</Label>
                <Input
                  value={businessUnit}
                  onChange={(e) => setBusinessUnit(e.target.value)}
                  placeholder="e.g., Structural Engineering"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Location</Label>
                <Input
                  value={location}
                  onChange={(e) => setLocationVal(e.target.value)}
                  placeholder="e.g., Riyadh, KSA"
                />
              </div>
              <div>
                <Label>Deadline</Label>
                <Input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>
            </div>
            <Button
              className="w-full bg-gradient-to-r from-teal-600 to-emerald-600"
              onClick={() => createMutation.mutate()}
              disabled={!campaignName.trim() || createMutation.isPending}
            >
              {createMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
              Create Campaign
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
