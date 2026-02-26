import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Users, ExternalLink, Copy, Pause, Play, Target, ArrowUpRight, MapPin, Calendar, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DISCIPLINES = [
  { value: "mep", label: "MEP" },
  { value: "bim", label: "BIM" },
  { value: "civil", label: "Civil" },
  { value: "architectural", label: "Architectural" },
  { value: "structural", label: "Structural" },
  { value: "electrical", label: "Electrical" },
  { value: "mechanical", label: "Mechanical" },
  { value: "plumbing", label: "Plumbing" },
  { value: "fire_protection", label: "Fire Protection" },
  { value: "sustainability", label: "Sustainability" },
  { value: "project_management", label: "Project Management" },
  { value: "other", label: "Other" },
];

export default function CampaignsPage() {
  const { toast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: "",
    discipline: "",
    experienceMin: "",
    experienceMax: "",
    location: "",
    description: "",
    scenarioQuestion: "",
  });

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['/api/campaigns'],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/campaigns", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      setShowCreate(false);
      setForm({ title: "", discipline: "", experienceMin: "", experienceMax: "", location: "", description: "", scenarioQuestion: "" });
      toast({ title: "Campaign created!", description: "Share the intake link to start receiving applications." });
    },
    onError: () => {
      toast({ title: "Failed to create campaign", variant: "destructive" });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await apiRequest("PATCH", `/api/campaigns/${id}`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
    },
  });

  const handleCreate = () => {
    if (!form.title || !form.discipline) {
      toast({ title: "Please fill in title and discipline", variant: "destructive" });
      return;
    }
    createMutation.mutate({
      ...form,
      experienceMin: form.experienceMin ? parseInt(form.experienceMin) : null,
      experienceMax: form.experienceMax ? parseInt(form.experienceMax) : null,
    });
  };

  const copyLink = (slug: string) => {
    const link = `${window.location.origin}/apply/${slug}`;
    navigator.clipboard.writeText(link);
    toast({ title: "Link copied!", description: "Share this link with candidates." });
  };

  const activeCampaigns = (campaigns as any[]).filter(c => c.status === 'active').length;

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8 max-w-[1200px]">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Campaigns</h1>
            <p className="text-sm text-gray-500 mt-1">
              {(campaigns as any[]).length > 0 
                ? `${(campaigns as any[]).length} total campaigns, ${activeCampaigns} active`
                : 'Create campaigns and manage candidate intake'
              }
            </p>
          </div>
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button className="bg-[#1a1f2e] hover:bg-[#252b3d] text-white shadow-sm h-9">
                <Plus className="h-3.5 w-3.5 mr-1.5" /> New Campaign
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-lg">Create Hiring Campaign</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Role Title *</Label>
                  <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Senior MEP Engineer" className="h-10" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Discipline *</Label>
                  <Select value={form.discipline} onValueChange={v => setForm({ ...form, discipline: v })}>
                    <SelectTrigger className="h-10"><SelectValue placeholder="Select discipline" /></SelectTrigger>
                    <SelectContent>
                      {DISCIPLINES.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Min Experience (years)</Label>
                    <Input type="number" value={form.experienceMin} onChange={e => setForm({ ...form, experienceMin: e.target.value })} className="h-10" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Max Experience (years)</Label>
                    <Input type="number" value={form.experienceMax} onChange={e => setForm({ ...form, experienceMax: e.target.value })} className="h-10" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Location</Label>
                  <Input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="e.g. Dubai, UAE" className="h-10" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Description</Label>
                  <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Brief role description..." rows={3} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Scenario Question (optional)</Label>
                  <Textarea value={form.scenarioQuestion} onChange={e => setForm({ ...form, scenarioQuestion: e.target.value })} placeholder="e.g. A client reports water leaks in a newly completed hospital wing..." rows={3} />
                  <p className="text-[11px] text-gray-400">One short practical question candidates will answer during intake</p>
                </div>
                <Button onClick={handleCreate} className="w-full bg-[#1a1f2e] hover:bg-[#252b3d] h-10" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create Campaign"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="border-0 shadow-sm">
                <CardContent className="p-5">
                  <Skeleton className="h-5 w-48 mb-3" />
                  <Skeleton className="h-4 w-32 mb-2" />
                  <Skeleton className="h-3 w-24" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (campaigns as any[]).length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
                <Target className="h-7 w-7 text-gray-400" />
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1.5">No campaigns yet</h3>
              <p className="text-sm text-gray-500 mb-5 max-w-sm mx-auto">Create your first hiring campaign to generate intake links and start receiving candidates.</p>
              <Button onClick={() => setShowCreate(true)} className="bg-[#1a1f2e] hover:bg-[#252b3d] h-9 shadow-sm">
                <Plus className="h-3.5 w-3.5 mr-1.5" /> Create Campaign
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {(campaigns as any[]).map((c: any) => (
              <Card key={c.id} className="border-0 shadow-sm hover:shadow-md transition-all group">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2.5 mb-2">
                        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${c.status === 'active' ? 'bg-emerald-500' : c.status === 'paused' ? 'bg-amber-500' : 'bg-gray-300'}`} />
                        <Link href={`/employer/campaigns/${c.id}`}>
                          <span className="text-[15px] font-semibold text-gray-900 hover:text-teal-600 cursor-pointer transition-colors">{c.title}</span>
                        </Link>
                        <Badge variant="secondary" className={`text-[10px] font-semibold uppercase tracking-wider ${
                          c.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 
                          c.status === 'paused' ? 'bg-amber-50 text-amber-700 border-amber-100' : 
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {c.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-400">
                        {c.discipline && (
                          <span className="flex items-center gap-1">
                            <Briefcase className="h-3 w-3" />
                            {c.discipline?.replace(/_/g, ' ').replace(/\b\w/g, (ch: string) => ch.toUpperCase())}
                          </span>
                        )}
                        {c.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {c.location}
                          </span>
                        )}
                        {c.experienceMin && (
                          <span>{c.experienceMin}-{c.experienceMax || '+'} years</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-xl font-bold text-gray-900">{c.candidateCount || c.candidate_count || 0}</div>
                        <div className="text-[10px] text-gray-400 font-medium">candidates</div>
                      </div>
                      <div className="flex gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyLink(c.slug)} title="Copy intake link">
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => window.open(`/apply/${c.slug}`, '_blank')} title="Preview">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleStatusMutation.mutate({ id: c.id, status: c.status === 'active' ? 'paused' : 'active' })}>
                          {c.status === 'active' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </EmployerLayout>
  );
}
