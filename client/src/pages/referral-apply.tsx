import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Loader2, Upload, CheckCircle2, Briefcase, Building2,
  ArrowRight, FileText, Brain, AlertCircle
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function ReferralApply() {
  const params = useParams<{ token: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState<"loading" | "info" | "apply" | "success" | "error">("loading");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [candidateId, setCandidateId] = useState<string | null>(null);
  const [jobInfo, setJobInfo] = useState<any>(null);

  const { data: linkData, error: linkError, isLoading } = useQuery<any>({
    queryKey: ["/api/jobs/referral/validate", params.token],
    retry: false,
  });

  useEffect(() => {
    if (linkData) {
      setJobInfo(linkData);
      setStep("info");
    }
    if (linkError) {
      setStep("error");
    }
  }, [linkData, linkError]);

  const applyMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("name", name);
      fd.append("email", email);
      if (cvFile) fd.append("cv_file", cvFile);
      if (jobInfo?.job_posting_id) fd.append("job_posting_id", jobInfo.job_posting_id);
      if (params.token) fd.append("referral_token", params.token);

      const res = await fetch("/api/public/apply", {
        method: "POST",
        body: fd,
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: (data) => {
      setCandidateId(data.candidate_id);
      setStep("success");
      toast({ title: "Application submitted!" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  if (isLoading || step === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <Loader2 className="w-10 h-10 text-teal-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-500">Verifying referral link...</p>
        </motion.div>
      </div>
    );
  }

  if (step === "error") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="max-w-md border-0 shadow-xl">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Invalid or Expired Link</h2>
              <p className="text-slate-500 mb-6">This referral link is no longer valid. Please contact the employer for a new one.</p>
              <Button variant="outline" onClick={() => setLocation("/")}>
                Go to Homepage
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (step === "success") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", damping: 20 }}>
          <Card className="max-w-md border-0 shadow-xl">
            <CardContent className="p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"
              >
                <CheckCircle2 className="w-10 h-10 text-white" />
              </motion.div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Application Submitted!</h2>
              <p className="text-slate-500 mb-6">Your CV has been uploaded and is being analyzed by our AI. Review your profile and then take the assessment.</p>
              {candidateId && (
                <Button
                  className="bg-gradient-to-r from-teal-600 to-emerald-600 shadow-lg shadow-teal-500/20"
                  onClick={() => setLocation(`/profile-review/${candidateId}${jobInfo?.job_posting_id ? `?job=${jobInfo.job_posting_id}` : ""}`)}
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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <AnimatePresence mode="wait">
          {step === "info" && (
            <motion.div key="info" initial="hidden" animate="visible" exit={{ opacity: 0 }} variants={fadeUp}>
              <Card className="border-0 shadow-xl overflow-hidden">
                <div className="bg-gradient-to-r from-teal-600 to-emerald-600 p-8 text-white">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                      <Briefcase className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-teal-100 text-sm">You've been invited to apply for</p>
                      <h1 className="text-2xl font-bold">{jobInfo?.job_title}</h1>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-teal-100">
                    <Building2 className="w-4 h-4" />
                    <span>{jobInfo?.organization_name}</span>
                  </div>
                </div>
                <CardContent className="p-8">
                  {jobInfo?.job_description && (
                    <div className="mb-6">
                      <h3 className="font-semibold text-slate-900 mb-2">About this role</h3>
                      <p className="text-slate-500 text-sm leading-relaxed">{jobInfo.job_description}</p>
                    </div>
                  )}
                  {jobInfo?.skills_required && Array.isArray(jobInfo.skills_required) && jobInfo.skills_required.length > 0 && (
                    <div className="mb-6">
                      <h3 className="font-semibold text-slate-900 mb-2">Required Skills</h3>
                      <div className="flex flex-wrap gap-2">
                        {jobInfo.skills_required.map((s: string, i: number) => (
                          <Badge key={i} className="bg-teal-50 text-teal-700 border-0">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="bg-slate-50 rounded-xl p-4 mb-6">
                    <h3 className="font-semibold text-slate-900 mb-3 text-sm">Application Process</h3>
                    <div className="space-y-3">
                      {[
                        { icon: FileText, text: "Upload your resume/CV" },
                        { icon: Brain, text: "Take adaptive assessment (10-20 questions)" },
                        { icon: CheckCircle2, text: "Get AI-evaluated and scored" },
                      ].map((s, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-emerald-500 rounded-lg flex items-center justify-center">
                            <s.icon className="w-4 h-4 text-white" />
                          </div>
                          <span className="text-sm text-slate-600">{s.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <Button
                    className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 py-6 text-lg rounded-xl shadow-lg shadow-teal-500/20"
                    onClick={() => setStep("apply")}
                  >
                    Apply Now
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === "apply" && (
            <motion.div key="apply" initial="hidden" animate="visible" exit={{ opacity: 0 }} variants={fadeUp}>
              <Card className="border-0 shadow-xl">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xl">Apply for {jobInfo?.job_title}</CardTitle>
                  <CardDescription>at {jobInfo?.organization_name}</CardDescription>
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
                      <Label htmlFor="cv">Resume / CV</Label>
                      <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-teal-300 transition-colors cursor-pointer" onClick={() => document.getElementById("cv")?.click()}>
                        <Input id="cv" type="file" accept=".pdf,.doc,.docx" onChange={(e) => setCvFile(e.target.files?.[0] || null)} className="hidden" />
                        {cvFile ? (
                          <div className="flex items-center justify-center gap-2 text-teal-600">
                            <FileText className="w-5 h-5" />
                            <span className="font-medium">{cvFile.name}</span>
                          </div>
                        ) : (
                          <>
                            <Upload className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm text-slate-500">Click to upload or drag your CV here</p>
                            <p className="text-xs text-slate-400 mt-1">PDF, DOC, or DOCX</p>
                          </>
                        )}
                      </div>
                    </div>
                    <Button
                      type="submit"
                      className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 py-6 text-lg rounded-xl shadow-lg shadow-teal-500/20"
                      disabled={applyMutation.isPending || !cvFile}
                    >
                      {applyMutation.isPending ? (
                        <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Uploading &amp; Analyzing...</>
                      ) : (
                        <><Upload className="w-5 h-5 mr-2" /> Submit Application</>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
