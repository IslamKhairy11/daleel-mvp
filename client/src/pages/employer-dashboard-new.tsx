import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { apiRequest, queryClient, clearToken } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Users, FileCheck, BarChart3, Plus, Zap, LogOut, Loader2 } from "lucide-react";

export default function EmployerDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formFile, setFormFile] = useState<File | null>(null);

  const { data: candidates, isLoading } = useQuery<any[]>({
    queryKey: ["/api/candidates"],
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
      setFormName("");
      setFormEmail("");
      setFormFile(null);
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const scoreMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/candidates/${id}/score`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/candidates"] });
      toast({ title: "Scoring complete" });
    },
    onError: (e: Error) => {
      toast({ title: "Scoring failed", description: e.message, variant: "destructive" });
    },
  });

  const handleLogout = () => {
    clearToken();
    setLocation("/");
  };

  const total = candidates?.length || 0;
  const parsed = candidates?.filter((c: any) => c.parsed_status === "parsed").length || 0;
  const scored = candidates?.filter((c: any) => c.scores?.final_score != null).length || 0;

  const statusBadge = (status: string | null) => {
    if (status === "parsed") return <Badge className="bg-green-100 text-green-700 border-0">Parsed</Badge>;
    if (status === "error") return <Badge variant="destructive">Error</Badge>;
    return <Badge variant="secondary">Pending</Badge>;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/">
            <span className="text-xl font-bold text-teal-600 cursor-pointer">Daleel.ai</span>
          </Link>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Employer Dashboard</h1>
            <p className="text-gray-500">Manage and evaluate candidates</p>
          </div>
          <Button className="bg-teal-600 hover:bg-teal-700" onClick={() => setDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" /> Add Candidate
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {[
            { label: "Total Candidates", value: total, icon: Users, color: "text-blue-600 bg-blue-50" },
            { label: "CVs Parsed", value: parsed, icon: FileCheck, color: "text-green-600 bg-green-50" },
            { label: "Scored", value: scored, icon: BarChart3, color: "text-teal-600 bg-teal-50" },
          ].map((s) => (
            <Card key={s.label}>
              <CardContent className="p-6 flex items-center gap-4">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${s.color}`}>
                  <s.icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{s.label}</p>
                  <p className="text-2xl font-bold">{s.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Candidates</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : !candidates?.length ? (
              <div className="text-center py-12 text-gray-500">
                <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No candidates yet. Add your first candidate to get started.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {candidates.map((c: any) => (
                    <TableRow
                      key={c.id}
                      className="cursor-pointer"
                      onClick={() => setLocation(`/employer/candidates/${c.id}`)}
                    >
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell>{c.email}</TableCell>
                      <TableCell>{statusBadge(c.parsed_status)}</TableCell>
                      <TableCell>
                        {c.scores?.final_score != null ? (
                          <span className="font-semibold text-teal-600">
                            {Number(c.scores.final_score).toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-teal-200 text-teal-600 hover:bg-teal-50"
                          disabled={scoreMutation.isPending || c.parsed_status !== "parsed"}
                          onClick={(e) => {
                            e.stopPropagation();
                            scoreMutation.mutate(c.id);
                          }}
                        >
                          {scoreMutation.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <><Zap className="w-4 h-4 mr-1" /> Score</>
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Candidate</DialogTitle>
            <DialogDescription>Upload a CV to create a new candidate profile.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="cand-name">Name</Label>
              <Input id="cand-name" value={formName} onChange={(e) => setFormName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cand-email">Email</Label>
              <Input id="cand-email" type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cand-cv">CV File</Label>
              <Input id="cand-cv" type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFormFile(e.target.files?.[0] || null)} />
            </div>
            <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700" disabled={addMutation.isPending}>
              {addMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Candidate
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
