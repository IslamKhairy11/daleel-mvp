import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Users, ExternalLink, Copy, Pause, Play } from "lucide-react";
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

  return (
    <EmployerLayout>
      <div className="p-6 max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Hiring Campaigns</h1>
            <p className="text-gray-500 mt-1">Create campaigns and manage candidate intake</p>
          </div>
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button className="bg-teal-600 hover:bg-teal-700"><Plus className="h-4 w-4 mr-2" /> New Campaign</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Hiring Campaign</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>Role Title *</Label>
                  <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Senior MEP Engineer" />
                </div>
                <div className="space-y-2">
                  <Label>Discipline *</Label>
                  <Select value={form.discipline} onValueChange={v => setForm({ ...form, discipline: v })}>
                    <SelectTrigger><SelectValue placeholder="Select discipline" /></SelectTrigger>
                    <SelectContent>
                      {DISCIPLINES.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Min Experience (years)</Label>
                    <Input type="number" value={form.experienceMin} onChange={e => setForm({ ...form, experienceMin: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Max Experience (years)</Label>
                    <Input type="number" value={form.experienceMax} onChange={e => setForm({ ...form, experienceMax: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="e.g. Dubai, UAE" />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Brief role description..." rows={3} />
                </div>
                <div className="space-y-2">
                  <Label>Scenario Question (optional)</Label>
                  <Textarea value={form.scenarioQuestion} onChange={e => setForm({ ...form, scenarioQuestion: e.target.value })} placeholder="e.g. A client reports water leaks in a newly completed hospital wing..." rows={3} />
                  <p className="text-xs text-gray-400">One short practical question candidates will answer during intake</p>
                </div>
                <Button onClick={handleCreate} className="w-full bg-teal-600 hover:bg-teal-700" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create Campaign"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Loading campaigns...</div>
        ) : (campaigns as any[]).length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No campaigns yet</h3>
              <p className="text-gray-500 mb-4">Create your first hiring campaign to start receiving candidates.</p>
              <Button onClick={() => setShowCreate(true)} className="bg-teal-600 hover:bg-teal-700">
                <Plus className="h-4 w-4 mr-2" /> Create Campaign
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {(campaigns as any[]).map((c: any) => (
              <Card key={c.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Link href={`/employer/campaigns/${c.id}`}>
                          <span className="text-lg font-semibold text-gray-900 hover:text-teal-600 cursor-pointer">{c.title}</span>
                        </Link>
                        <Badge variant={c.status === 'active' ? 'default' : c.status === 'paused' ? 'secondary' : 'outline'}
                          className={c.status === 'active' ? 'bg-green-100 text-green-800' : ''}>
                          {c.status}
                        </Badge>
                      </div>
                      <div className="flex gap-4 text-sm text-gray-500">
                        <span>{c.discipline?.replace(/_/g, ' ').replace(/\b\w/g, (ch: string) => ch.toUpperCase())}</span>
                        {c.location && <span>{c.location}</span>}
                        {c.experienceMin && <span>{c.experienceMin}-{c.experienceMax || '+'} years</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-teal-600">{c.candidateCount || 0}</div>
                        <div className="text-xs text-gray-400">candidates</div>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => copyLink(c.slug)} title="Copy intake link">
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => window.open(`/apply/${c.slug}`, '_blank')} title="Preview intake form">
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => toggleStatusMutation.mutate({ id: c.id, status: c.status === 'active' ? 'paused' : 'active' })}>
                          {c.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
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
