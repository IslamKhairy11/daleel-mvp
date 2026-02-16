import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  Users, Search, Download, FileSpreadsheet, Eye, AlertTriangle,
  GraduationCap, Briefcase, Award, TrendingUp, ArrowUpDown, ChevronLeft
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

type SortKey = "name" | "years_experience" | "final_score" | "created_at";
type SortDir = "asc" | "desc";

export default function TalentPool() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const { data: pool, isLoading } = useQuery<any[]>({
    queryKey: ["/api/candidates/pool/dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/candidates/pool/dashboard", {
        headers: { Authorization: `Bearer ${localStorage.getItem("daleel_token")}` },
      });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const filtered = useMemo(() => {
    if (!pool) return [];
    let items = [...pool];

    if (search.trim()) {
      const q = search.toLowerCase();
      items = items.filter(c =>
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.last_employer?.toLowerCase().includes(q) ||
        c.education_field?.toLowerCase().includes(q) ||
        c.skills?.some((s: string) => s.toLowerCase().includes(q))
      );
    }

    if (statusFilter !== "all") {
      items = items.filter(c => c.parsed_status === statusFilter);
    }

    items.sort((a, b) => {
      let av = a[sortKey];
      let bv = b[sortKey];
      if (av == null) av = sortDir === "asc" ? Infinity : -Infinity;
      if (bv == null) bv = sortDir === "asc" ? Infinity : -Infinity;
      if (typeof av === "string") {
        return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === "asc" ? av - bv : bv - av;
    });

    return items;
  }, [pool, search, statusFilter, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const stats = useMemo(() => {
    if (!pool) return { total: 0, scored: 0, avgScore: 0, withGaps: 0 };
    const scored = pool.filter(c => c.final_score != null);
    return {
      total: pool.length,
      scored: scored.length,
      avgScore: scored.length > 0 ? scored.reduce((s, c) => s + c.final_score, 0) / scored.length : 0,
      withGaps: pool.filter(c => c.gaps?.length > 0).length,
    };
  }, [pool]);

  const exportCSV = () => {
    if (!filtered.length) return;
    const headers = ["Name", "Email", "Experience (yrs)", "Education", "Field", "Last Employer", "Last Position", "Skills", "Final Score", "Technical", "Cognitive", "Behavioral", "Experience Depth", "Gaps", "Status"];
    const rows = filtered.map(c => [
      c.name, c.email,
      c.years_experience ?? "",
      c.education_degree || "",
      c.education_field || "",
      c.last_employer || "",
      c.last_position || "",
      (c.skills || []).join("; "),
      c.final_score != null ? c.final_score.toFixed(1) : "",
      c.technical_score != null ? c.technical_score.toFixed(1) : "",
      c.cognitive_score != null ? c.cognitive_score.toFixed(1) : "",
      c.behavioral_alignment != null ? c.behavioral_alignment.toFixed(1) : "",
      c.experience_depth != null ? c.experience_depth.toFixed(1) : "",
      (c.gaps || []).join("; "),
      c.parsed_status || "",
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map((v: any) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `talent-pool-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportXLSX = async () => {
    if (!filtered.length) return;
    const XLSX = await import("xlsx");
    const wsData = [
      ["Name", "Email", "Experience (yrs)", "Education", "Field", "Last Employer", "Last Position", "Skills", "Final Score", "Technical", "Cognitive", "Behavioral", "Experience Depth", "Gaps", "Status"],
      ...filtered.map(c => [
        c.name, c.email,
        c.years_experience ?? "",
        c.education_degree || "",
        c.education_field || "",
        c.last_employer || "",
        c.last_position || "",
        (c.skills || []).join("; "),
        c.final_score != null ? Number(c.final_score.toFixed(1)) : "",
        c.technical_score != null ? Number(c.technical_score.toFixed(1)) : "",
        c.cognitive_score != null ? Number(c.cognitive_score.toFixed(1)) : "",
        c.behavioral_alignment != null ? Number(c.behavioral_alignment.toFixed(1)) : "",
        c.experience_depth != null ? Number(c.experience_depth.toFixed(1)) : "",
        (c.gaps || []).join("; "),
        c.parsed_status || "",
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws["!cols"] = [
      { wch: 25 }, { wch: 30 }, { wch: 12 }, { wch: 20 }, { wch: 20 },
      { wch: 25 }, { wch: 25 }, { wch: 40 }, { wch: 10 }, { wch: 10 },
      { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 30 }, { wch: 10 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Talent Pool");
    XLSX.writeFile(wb, `talent-pool-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const SortHeader = ({ label, field }: { label: string; field: SortKey }) => (
    <TableHead
      className="text-xs font-medium text-slate-400 uppercase cursor-pointer select-none hover:text-slate-600 transition-colors"
      onClick={() => toggleSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        <ArrowUpDown className={`w-3 h-3 ${sortKey === field ? "text-teal-600" : "text-slate-300"}`} />
      </div>
    </TableHead>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50/30">
      <div className="container mx-auto px-4 py-8 max-w-[1400px]">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <Button variant="ghost" size="sm" className="mb-3 text-slate-500" onClick={() => setLocation("/employer/dashboard")}>
            <ChevronLeft className="w-4 h-4 mr-1" /> Back to Dashboard
          </Button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Talent Pool Dashboard</h1>
              <p className="text-sm text-slate-500 mt-1">Your complete candidate database with scores, education, and gap analysis</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={exportCSV} disabled={!filtered.length}>
                <Download className="w-4 h-4 mr-1" /> CSV
              </Button>
              <Button variant="outline" size="sm" onClick={exportXLSX} disabled={!filtered.length}>
                <FileSpreadsheet className="w-4 h-4 mr-1" /> XLSX
              </Button>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Users className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 font-medium">Total Candidates</p>
                  <p className="text-xl font-bold text-slate-900">{isLoading ? "—" : stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <Award className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 font-medium">Scored</p>
                  <p className="text-xl font-bold text-slate-900">{isLoading ? "—" : stats.scored}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-teal-100 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-teal-600" />
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 font-medium">Avg Score</p>
                  <p className="text-xl font-bold text-slate-900">{isLoading ? "—" : stats.avgScore > 0 ? stats.avgScore.toFixed(1) : "N/A"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 font-medium">With Gaps</p>
                  <p className="text-xl font-bold text-slate-900">{isLoading ? "—" : stats.withGaps}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <CardTitle className="text-base">Candidate Pool</CardTitle>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Search name, email, skills, employer..."
                    className="pl-9 h-9 w-64 text-sm"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9 text-xs w-32">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="parsed">Parsed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : !filtered.length ? (
              <div className="text-center py-16">
                <Users className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                <p className="text-sm text-slate-500 mb-1">No candidates found</p>
                <p className="text-xs text-slate-400">
                  {search ? "Try adjusting your search terms" : "Add candidates through campaigns or direct upload"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent border-slate-100">
                      <SortHeader label="Name" field="name" />
                      <SortHeader label="Experience" field="years_experience" />
                      <TableHead className="text-xs font-medium text-slate-400 uppercase">Education</TableHead>
                      <TableHead className="text-xs font-medium text-slate-400 uppercase">Last Employer</TableHead>
                      <TableHead className="text-xs font-medium text-slate-400 uppercase">Skills</TableHead>
                      <SortHeader label="Score" field="final_score" />
                      <TableHead className="text-xs font-medium text-slate-400 uppercase">Dimensions</TableHead>
                      <TableHead className="text-xs font-medium text-slate-400 uppercase">Gaps</TableHead>
                      <TableHead className="text-xs font-medium text-slate-400 uppercase">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((c: any) => (
                      <TableRow key={c.id} className="border-slate-50 hover:bg-slate-50/50">
                        <TableCell>
                          <div>
                            <p className="text-sm font-medium text-slate-900">{c.name}</p>
                            <p className="text-[11px] text-slate-400">{c.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                            <span className="text-sm text-slate-700">
                              {c.years_experience != null ? `${Number(c.years_experience).toFixed(0)} yrs` : "—"}
                            </span>
                          </div>
                          {c.last_position && (
                            <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[140px]">{c.last_position}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="max-w-[160px]">
                            {c.education_degree ? (
                              <>
                                <div className="flex items-center gap-1">
                                  <GraduationCap className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="text-xs text-slate-700 truncate">{c.education_degree}</span>
                                </div>
                                {c.education_field && (
                                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">{c.education_field}</p>
                                )}
                              </>
                            ) : (
                              <span className="text-xs text-slate-300">—</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-slate-700 truncate block max-w-[140px]">
                            {c.last_employer || "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1 max-w-[180px]">
                            {c.skills?.slice(0, 3).map((s: string, i: number) => (
                              <Badge key={i} variant="secondary" className="text-[9px] h-4 px-1.5 bg-slate-100 text-slate-600">
                                {s}
                              </Badge>
                            ))}
                            {c.skills?.length > 3 && (
                              <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-slate-100 text-slate-500">
                                +{c.skills.length - 3}
                              </Badge>
                            )}
                            {(!c.skills || c.skills.length === 0) && <span className="text-xs text-slate-300">—</span>}
                          </div>
                        </TableCell>
                        <TableCell>
                          {c.final_score != null ? (
                            <span className={`text-sm font-bold ${
                              c.final_score >= 70 ? "text-emerald-600" :
                              c.final_score >= 40 ? "text-amber-600" :
                              "text-red-500"
                            }`}>
                              {c.final_score.toFixed(1)}
                            </span>
                          ) : <span className="text-xs text-slate-300">—</span>}
                        </TableCell>
                        <TableCell>
                          {c.technical_score != null ? (
                            <div className="space-y-0.5 text-[10px]">
                              <div className="flex justify-between"><span className="text-slate-400">Tech</span><span className="font-medium text-slate-600">{c.technical_score.toFixed(0)}</span></div>
                              <div className="flex justify-between"><span className="text-slate-400">Cog</span><span className="font-medium text-slate-600">{c.cognitive_score?.toFixed(0) ?? "—"}</span></div>
                              <div className="flex justify-between"><span className="text-slate-400">Beh</span><span className="font-medium text-slate-600">{c.behavioral_alignment?.toFixed(0) ?? "—"}</span></div>
                              <div className="flex justify-between"><span className="text-slate-400">Exp</span><span className="font-medium text-slate-600">{c.experience_depth?.toFixed(0) ?? "—"}</span></div>
                            </div>
                          ) : <span className="text-xs text-slate-300">—</span>}
                        </TableCell>
                        <TableCell>
                          {c.gaps?.length > 0 ? (
                            <div className="flex flex-wrap gap-1 max-w-[140px]">
                              {c.gaps.map((g: string, i: number) => (
                                <Badge key={i} className="text-[9px] h-4 px-1.5 bg-amber-50 text-amber-700 border-0">
                                  {g}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <Badge className="text-[9px] h-4 px-1.5 bg-emerald-50 text-emerald-600 border-0">Clean</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0"
                            onClick={() => setLocation(`/employer/candidates/${c.id}`)}>
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {filtered.length > 0 && (
          <p className="text-xs text-slate-400 mt-3 text-right">
            Showing {filtered.length} of {pool?.length || 0} candidates
          </p>
        )}
      </div>
    </div>
  );
}
