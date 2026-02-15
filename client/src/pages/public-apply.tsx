import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Upload, CheckCircle2, FileText, ArrowLeft, Brain, ArrowRight } from "lucide-react";

export default function PublicApply() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [candidateId, setCandidateId] = useState<string | null>(null);

  const applyMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("name", name);
      fd.append("email", email);
      if (cvFile) fd.append("cv_file", cvFile);
      const res = await fetch("/api/public/apply", { method: "POST", body: fd });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: (data) => {
      setCandidateId(data.candidate_id);
      setSubmitted(true);
      toast({ title: "Application submitted!" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", damping: 20 }}>
          <Card className="max-w-md border-0 shadow-xl">
            <CardContent className="p-10 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"
              >
                <CheckCircle2 className="w-10 h-10 text-white" />
              </motion.div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Application Submitted!</h2>
              <p className="text-slate-500 mb-6">Your CV has been uploaded and is being analyzed by our AI. Review your profile next.</p>
              {candidateId && (
                <Button
                  className="bg-gradient-to-r from-teal-600 to-emerald-600 shadow-lg"
                  onClick={() => setLocation(`/profile-review/${candidateId}`)}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Review Profile
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-50/50 via-white to-white" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md relative z-10">
        <div className="text-center mb-6">
          <button onClick={() => setLocation("/")} className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-teal-600 transition-colors mb-4">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </button>
        </div>
        <Card className="border-0 shadow-xl">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-2xl tracking-tight">Apply as Candidate</CardTitle>
            <CardDescription>Upload your CV and get AI-evaluated</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); applyMutation.mutate(); }} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Your full name" className="rounded-lg h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@email.com" className="rounded-lg h-11" />
              </div>
              <div className="space-y-2">
                <Label>Resume / CV</Label>
                <div
                  className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-teal-300 transition-colors cursor-pointer"
                  onClick={() => document.getElementById("cv-file")?.click()}
                >
                  <Input id="cv-file" type="file" accept=".pdf,.doc,.docx" onChange={(e) => setCvFile(e.target.files?.[0] || null)} className="hidden" />
                  {cvFile ? (
                    <div className="flex items-center justify-center gap-2 text-teal-600">
                      <FileText className="w-5 h-5" />
                      <span className="font-medium">{cvFile.name}</span>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm text-slate-500">Click to upload your CV</p>
                      <p className="text-xs text-slate-400 mt-1">PDF, DOC, or DOCX</p>
                    </>
                  )}
                </div>
              </div>
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 py-5 rounded-lg shadow-lg shadow-teal-500/20"
                disabled={applyMutation.isPending || !cvFile}
              >
                {applyMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
                ) : (
                  <><Upload className="w-4 h-4 mr-2" /> Submit Application</>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
