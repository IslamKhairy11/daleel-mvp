import { useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { 
  ArrowLeft, Copy, Search, Filter, CheckCircle, XCircle, 
  ChevronUp, ChevronDown, FileText, Brain, Star, AlertTriangle, Loader2, Download, Trash2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import * as XLSX from "xlsx";

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("score");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
  const [showDetail, setShowDetail] = useState(false);

  const { data: campaign } = useQuery({ queryKey: ['/api/campaigns', id] });
  const { data: candidates = [], isLoading } = useQuery({ queryKey: ['/api/campaigns', id, 'candidates'] });

  const shortlistMutation = useMutation({
    mutationFn: async (candidateId: string) => {
      const res = await apiRequest("POST", `/api/candidates/${candidateId}/shortlist`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns', id, 'candidates'] });
      toast({ title: "Candidate shortlisted" });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (candidateId: string) => {
      const res = await apiRequest("POST", `/api/candidates/${candidateId}/reject`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns', id, 'candidates'] });
      toast({ title: "Candidate rejected" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (candidateId: string) => {
      const res = await apiRequest("DELETE", `/api/candidates/${candidateId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns', id, 'candidates'] });
      toast({ title: "Candidate removed" });
    },
  });

  const notesMutation = useMutation({
    mutationFn: async ({ candidateId, notes }: { candidateId: string; notes: string }) => {
      const res = await apiRequest("PATCH", `/api/candidates/${candidateId}`, { employerNotes: notes });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns', id, 'candidates'] });
    },
  });

  const filtered = (candidates as any[])
    .filter((c: any) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (search) {
        const s = search.toLowerCase();
        return c.fullName?.toLowerCase().includes(s) || c.email?.toLowerCase().includes(s) ||
          c.confirmedData?.discipline?.toLowerCase().includes(s) || c.confirmedData?.university?.toLowerCase().includes(s);
      }
      return true;
    })
    .sort((a: any, b: any) => {
      let aVal: number, bVal: number;
      if (sortBy === "score") {
        aVal = a.layer1Scores?.overall || 0;
        bVal = b.layer1Scores?.overall || 0;
      } else if (sortBy === "experience") {
        aVal = a.intakeResponses?.yearsExperience || 0;
        bVal = b.intakeResponses?.yearsExperience || 0;
      } else {
        aVal = new Date(a.submittedAt).getTime();
        bVal = new Date(b.submittedAt).getTime();
      }
      return sortDir === "desc" ? bVal - aVal : aVal - bVal;
    });

  const statusCounts = (candidates as any[]).reduce((acc: any, c: any) => {
    acc[c.status] = (acc[c.status] || 0) + 1;
    return acc;
  }, {});

  const buildExportRows = (data: any[]) => {
    return data.map((c: any) => ({
      "Full Name": c.fullName || "",
      "Email": c.email || "",
      "Phone": c.phone || "",
      "Discipline": c.confirmedData?.discipline || c.parsedCv?.discipline || "",
      "University": c.confirmedData?.university || "",
      "Graduation Year": c.confirmedData?.graduationYear || "",
      "Grade": c.confirmedData?.generalGrade || "",
      "Last Employer": c.confirmedData?.lastEmployer || "",
      "Last Position": c.confirmedData?.lastPosition || "",
      "Years of Experience": c.intakeResponses?.yearsExperience || "",
      "Current Role": c.intakeResponses?.currentRole || "",
      "Tools Used": c.intakeResponses?.toolsUsed?.join(", ") || "",
      "Project Types": c.intakeResponses?.projectTypes?.join(", ") || "",
      "Overall Score (%)": c.layer1Scores?.overall ? (c.layer1Scores.overall * 100).toFixed(0) : "",
      "CV Consistency (%)": c.layer1Scores?.cvConsistency ? (c.layer1Scores.cvConsistency * 100).toFixed(0) : "",
      "Role Relevance (%)": c.layer1Scores?.roleRelevance ? (c.layer1Scores.roleRelevance * 100).toFixed(0) : "",
      "Experience Alignment (%)": c.layer1Scores?.experienceAlignment ? (c.layer1Scores.experienceAlignment * 100).toFixed(0) : "",
      "Skill Confidence": c.layer1Scores?.skillConfidence || "",
      "Flags": c.layer1Scores?.flags?.join("; ") || "",
      "Status": c.status || "",
      "Layer 2 Score": c.layer2Assessment?.overallScore || "",
      "Employer Notes": c.employerNotes || "",
      "Applied Date": c.submittedAt ? new Date(c.submittedAt).toLocaleDateString() : "",
    }));
  };

  const exportCSV = () => {
    const rows = buildExportRows(filtered);
    if (rows.length === 0) { toast({ title: "No candidates to export" }); return; }
    const headers = Object.keys(rows[0]);
    const csvContent = [
      headers.join(","),
      ...rows.map(row => headers.map(h => {
        const val = String((row as any)[h] ?? "");
        return val.includes(",") || val.includes('"') || val.includes("\n")
          ? `"${val.replace(/"/g, '""')}"` : val;
      }).join(","))
    ].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(campaign as any)?.title || "campaign"}_candidates.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "CSV exported successfully" });
  };

  const exportXLSX = () => {
    const rows = buildExportRows(filtered);
    if (rows.length === 0) { toast({ title: "No candidates to export" }); return; }
    const ws = XLSX.utils.json_to_sheet(rows);
    const colWidths = Object.keys(rows[0]).map(key => ({
      wch: Math.max(key.length, ...rows.map(r => String((r as any)[key] ?? "").length).slice(0, 50)) + 2
    }));
    ws["!cols"] = colWidths;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Candidates");
    XLSX.writeFile(wb, `${(campaign as any)?.title || "campaign"}_candidates.xlsx`);
    toast({ title: "XLSX exported successfully" });
  };

  const copyLink = () => {
    if (campaign) {
      navigator.clipboard.writeText(`${window.location.origin}/apply/${(campaign as any).slug}`);
      toast({ title: "Intake link copied!" });
    }
  };

  const getConfidenceBadge = (confidence: string) => {
    if (confidence === "High") return <Badge className="bg-green-100 text-green-800">High</Badge>;
    if (confidence === "Medium") return <Badge className="bg-yellow-100 text-yellow-800">Medium</Badge>;
    return <Badge className="bg-red-100 text-red-800">Low</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      applied: "bg-blue-100 text-blue-800",
      screened: "bg-purple-100 text-purple-800",
      shortlisted: "bg-green-100 text-green-800",
      advanced: "bg-teal-100 text-teal-800",
      rejected: "bg-red-100 text-red-800",
    };
    return <Badge className={styles[status] || ""}>{status}</Badge>;
  };

  return (
    <EmployerLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/employer/campaigns">
            <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{(campaign as any)?.title || "Campaign"}</h1>
            <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
              <span>{(campaign as any)?.discipline?.replace(/_/g, ' ')}</span>
              {(campaign as any)?.location && <span>· {(campaign as any).location}</span>}
              <span>· {(candidates as any[]).length} candidates</span>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline"><Download className="h-4 w-4 mr-2" /> Export</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={exportCSV}>
                <FileText className="h-4 w-4 mr-2" /> Export as CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={exportXLSX}>
                <FileText className="h-4 w-4 mr-2" /> Export as XLSX
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" onClick={copyLink}><Copy className="h-4 w-4 mr-2" /> Copy Link</Button>
        </div>

        <div className="grid grid-cols-5 gap-3 mb-6">
          {["all", "screened", "shortlisted", "advanced", "rejected"].map(s => (
            <Card key={s} className={`cursor-pointer transition-all ${statusFilter === s ? 'ring-2 ring-teal-500' : ''}`} onClick={() => setStatusFilter(s)}>
              <CardContent className="p-3 text-center">
                <div className="text-xl font-bold text-gray-900">{s === 'all' ? (candidates as any[]).length : statusCounts[s] || 0}</div>
                <div className="text-xs text-gray-500 capitalize">{s === 'all' ? 'All' : s}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3 top-3 text-gray-400" />
            <Input className="pl-9" placeholder="Search by name, email, discipline, university..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="score">Sort: Score</SelectItem>
              <SelectItem value="experience">Sort: Experience</SelectItem>
              <SelectItem value="date">Sort: Date</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => setSortDir(d => d === "desc" ? "asc" : "desc")}>
            {sortDir === "desc" ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </Button>
        </div>

        <div className="bg-white rounded-lg border overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Candidate</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Discipline</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Exp</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Score</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Confidence</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading candidates...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">No candidates found</td></tr>
              ) : filtered.map((c: any) => (
                <tr key={c.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => { setSelectedCandidate(c); setShowDetail(true); }}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{c.fullName}</div>
                    <div className="text-xs text-gray-400">{c.email}</div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{c.confirmedData?.discipline || c.parsedCv?.discipline || "—"}</td>
                  <td className="px-4 py-3 text-center text-sm">{c.intakeResponses?.yearsExperience || c.parsedCv?.yearsExperience || "—"}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-sm font-semibold ${(c.layer1Scores?.overall || 0) >= 0.7 ? 'text-green-600' : (c.layer1Scores?.overall || 0) >= 0.5 ? 'text-yellow-600' : 'text-red-600'}`}>
                      {c.layer1Scores?.overall ? (c.layer1Scores.overall * 100).toFixed(0) + '%' : "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {c.layer1Scores?.skillConfidence ? getConfidenceBadge(c.layer1Scores.skillConfidence) : "—"}
                  </td>
                  <td className="px-4 py-3 text-center">{getStatusBadge(c.status)}</td>
                  <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                    <div className="flex justify-center gap-1">
                      {c.status !== "shortlisted" && c.status !== "rejected" && c.status !== "advanced" && (
                        <>
                          <Button size="sm" variant="ghost" className="text-green-600" onClick={() => shortlistMutation.mutate(c.id)}>
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" className="text-red-600" onClick={() => rejectMutation.mutate(c.id)}>
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => {
                        if (window.confirm("Are you sure you want to permanently delete this candidate?")) {
                          deleteMutation.mutate(c.id);
                        }
                      }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Sheet open={showDetail} onOpenChange={setShowDetail}>
        <SheetContent className="w-[600px] sm:max-w-[600px] overflow-y-auto">
          {selectedCandidate && (
            <CandidateDetail 
              candidate={selectedCandidate} 
              campaign={campaign}
              onShortlist={() => { shortlistMutation.mutate(selectedCandidate.id); setShowDetail(false); }}
              onReject={() => { rejectMutation.mutate(selectedCandidate.id); setShowDetail(false); }}
              onNoteSave={(notes: string) => notesMutation.mutate({ candidateId: selectedCandidate.id, notes })}
              campaignId={id!}
            />
          )}
        </SheetContent>
      </Sheet>
    </EmployerLayout>
  );
}

function CandidateDetail({ candidate, campaign, onShortlist, onReject, onNoteSave, campaignId }: any) {
  const { toast } = useToast();
  const [notes, setNotes] = useState(candidate.employerNotes || "");
  const [l2Scenarios, setL2Scenarios] = useState<any[]>([]);
  const [l2Answers, setL2Answers] = useState<Record<string, string>>({});
  const [generating, setGenerating] = useState(false);

  const generateL2 = async () => {
    setGenerating(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/generate-layer2`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      setL2Scenarios(data.scenarios || []);
    } catch {
      toast({ title: "Failed to generate scenarios", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const submitL2 = async () => {
    const responses = l2Scenarios.map(s => ({
      questionId: s.id,
      question: s.question,
      answer: l2Answers[s.id] || "",
    }));

    try {
      await apiRequest("POST", `/api/candidates/${candidate.id}/submit-layer2`, { responses });
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns', campaignId, 'candidates'] });
      toast({ title: "Layer 2 evaluation complete" });
    } catch {
      toast({ title: "Evaluation failed", variant: "destructive" });
    }
  };

  const c = candidate;
  const scores = c.layer1Scores;
  const l2 = c.layer2Assessment;

  return (
    <div className="space-y-6">
      <SheetHeader>
        <SheetTitle className="text-xl">{c.fullName}</SheetTitle>
        <p className="text-sm text-gray-500">{c.email} {c.phone && `· ${c.phone}`}</p>
      </SheetHeader>

      <div className="flex gap-2">
        {c.status !== "shortlisted" && c.status !== "rejected" && c.status !== "advanced" && (
          <>
            <Button onClick={onShortlist} className="bg-green-600 hover:bg-green-700" size="sm"><CheckCircle className="h-4 w-4 mr-1" /> Shortlist</Button>
            <Button onClick={onReject} variant="destructive" size="sm"><XCircle className="h-4 w-4 mr-1" /> Reject</Button>
          </>
        )}
        {c.cvFileUrl && (
          <Button variant="outline" size="sm" onClick={() => window.open(c.cvFileUrl, '_blank')}>
            <FileText className="h-4 w-4 mr-1" /> View CV
          </Button>
        )}
      </div>

      <Card>
        <CardHeader className="py-3"><CardTitle className="text-sm font-medium">Candidate Summary</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <div><span className="text-gray-500">University:</span> {c.confirmedData?.university || "—"}</div>
            <div><span className="text-gray-500">Graduation:</span> {c.confirmedData?.graduationYear || "—"}</div>
            <div><span className="text-gray-500">Discipline:</span> {c.confirmedData?.discipline || "—"}</div>
            <div><span className="text-gray-500">Grade:</span> {c.confirmedData?.generalGrade || "—"}</div>
            <div><span className="text-gray-500">Last Employer:</span> {c.confirmedData?.lastEmployer || "—"}</div>
            <div><span className="text-gray-500">Last Position:</span> {c.confirmedData?.lastPosition || "—"}</div>
            <div><span className="text-gray-500">Experience:</span> {c.intakeResponses?.yearsExperience || "—"} years</div>
            <div><span className="text-gray-500">Current Role:</span> {c.intakeResponses?.currentRole || "—"}</div>
          </div>
          {c.intakeResponses?.toolsUsed?.length > 0 && (
            <div><span className="text-gray-500">Tools:</span> {c.intakeResponses.toolsUsed.join(", ")}</div>
          )}
          {c.intakeResponses?.projectTypes?.length > 0 && (
            <div><span className="text-gray-500">Projects:</span> {c.intakeResponses.projectTypes.join(", ")}</div>
          )}
        </CardContent>
      </Card>

      {scores && (
        <Card>
          <CardHeader className="py-3"><CardTitle className="text-sm font-medium flex items-center gap-2"><Star className="h-4 w-4 text-yellow-500" /> Layer 1 - Skill Confidence</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-lg font-bold text-gray-900">{(scores.overall * 100).toFixed(0)}%</div>
                <div className="text-xs text-gray-500">Overall</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-lg font-bold text-gray-900">{(scores.cvConsistency * 100).toFixed(0)}%</div>
                <div className="text-xs text-gray-500">CV Consistency</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-lg font-bold text-gray-900">{(scores.roleRelevance * 100).toFixed(0)}%</div>
                <div className="text-xs text-gray-500">Role Fit</div>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <div className="text-lg font-bold text-gray-900">{(scores.experienceAlignment * 100).toFixed(0)}%</div>
              <div className="text-xs text-gray-500">Experience Alignment</div>
            </div>
            {scores.flags?.length > 0 && (
              <div className="space-y-1">
                {scores.flags.map((f: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 rounded p-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {c.status === "shortlisted" && !l2 && (
        <Card>
          <CardHeader className="py-3"><CardTitle className="text-sm font-medium flex items-center gap-2"><Brain className="h-4 w-4 text-teal-600" /> Layer 2 - Deep Evaluation</CardTitle></CardHeader>
          <CardContent>
            {l2Scenarios.length === 0 ? (
              <Button onClick={generateL2} className="w-full bg-teal-600 hover:bg-teal-700" disabled={generating}>
                {generating ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating Scenarios...</> : "Generate Technical Scenarios"}
              </Button>
            ) : (
              <div className="space-y-4">
                {l2Scenarios.map((s, i) => (
                  <div key={s.id} className="space-y-2">
                    <Label className="font-medium">Scenario {i + 1}</Label>
                    <p className="text-sm text-gray-600">{s.question}</p>
                    <Textarea
                      placeholder="Candidate's response..."
                      value={l2Answers[s.id] || ""}
                      onChange={e => setL2Answers({ ...l2Answers, [s.id]: e.target.value })}
                      rows={3}
                    />
                  </div>
                ))}
                <Button onClick={submitL2} className="w-full bg-teal-600 hover:bg-teal-700">
                  Evaluate Responses
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {l2 && (
        <Card>
          <CardHeader className="py-3"><CardTitle className="text-sm font-medium flex items-center gap-2"><Brain className="h-4 w-4 text-teal-600" /> Layer 2 - Evaluation Report</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="bg-teal-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-teal-700">{l2.overallScore}/100</div>
              <div className="text-xs text-teal-600">Overall Score</div>
            </div>
            {l2.report?.strengths?.length > 0 && (
              <div>
                <div className="font-medium text-green-700 mb-1">Strengths</div>
                <ul className="list-disc pl-4 space-y-1 text-gray-600">{l2.report.strengths.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
              </div>
            )}
            {l2.report?.weaknesses?.length > 0 && (
              <div>
                <div className="font-medium text-amber-700 mb-1">Weaknesses</div>
                <ul className="list-disc pl-4 space-y-1 text-gray-600">{l2.report.weaknesses.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
              </div>
            )}
            {l2.report?.interviewFocusAreas?.length > 0 && (
              <div>
                <div className="font-medium text-blue-700 mb-1">Interview Focus Areas</div>
                <ul className="list-disc pl-4 space-y-1 text-gray-600">{l2.report.interviewFocusAreas.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
              </div>
            )}
            {l2.report?.redFlags?.length > 0 && (
              <div>
                <div className="font-medium text-red-700 mb-1">Red Flags</div>
                <ul className="list-disc pl-4 space-y-1 text-gray-600">{l2.report.redFlags.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="py-3"><CardTitle className="text-sm font-medium">Notes</CardTitle></CardHeader>
        <CardContent>
          <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add notes about this candidate..." rows={3} />
          <Button onClick={() => onNoteSave(notes)} variant="outline" size="sm" className="mt-2">Save Notes</Button>
        </CardContent>
      </Card>
    </div>
  );
}
