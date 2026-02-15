import { useState } from "react";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Upload, Loader2, FileText } from "lucide-react";

export default function PublicApply() {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<any>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("name", name);
      fd.append("email", email);
      if (file) fd.append("cv_file", file);
      const res = await fetch("/api/public/apply", { method: "POST", body: fd });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: (data) => {
      setResult(data);
      toast({ title: "Application submitted!" });
    },
    onError: (e: Error) => {
      toast({ title: "Submission failed", description: e.message, variant: "destructive" });
    },
  });

  if (result) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-white flex items-center justify-center p-4">
        <Card className="w-full max-w-lg">
          <CardContent className="p-8 text-center">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Submitted!</h2>
            <p className="text-gray-600 mb-6">{result.message}</p>
            {result.parsed_data && (
              <div className="text-left bg-gray-50 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">Parsed Summary</h3>
                {result.parsed_data.name && (
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-500">Name</span>
                    <span>{result.parsed_data.name}</span>
                  </div>
                )}
                {result.parsed_data.years_experience != null && (
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-500">Experience</span>
                    <span>{result.parsed_data.years_experience} years</span>
                  </div>
                )}
                {result.parsed_data.skills && (
                  <div className="mt-3">
                    <p className="text-sm text-gray-500 mb-2">Skills Detected</p>
                    <div className="flex flex-wrap gap-1">
                      {(Array.isArray(result.parsed_data.skills) ? result.parsed_data.skills : []).slice(0, 10).map((s: string, i: number) => (
                        <Badge key={i} variant="secondary" className="bg-teal-50 text-teal-700 border-0 text-xs">{s}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            <Link href="/">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-white flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <Link href="/">
            <span className="text-2xl font-bold text-teal-600 cursor-pointer">Daleel.ai</span>
          </Link>
          <CardTitle className="mt-4">Apply as Candidate</CardTitle>
          <CardDescription>Submit your CV for evaluation</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!file) {
                toast({ title: "Please upload your CV", variant: "destructive" });
                return;
              }
              mutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="apply-name">Full Name</Label>
              <Input id="apply-name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Your full name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="apply-email">Email</Label>
              <Input id="apply-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="apply-cv">CV / Resume</Label>
              <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center hover:border-teal-300 transition-colors">
                <Input
                  id="apply-cv"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                <label htmlFor="apply-cv" className="cursor-pointer">
                  {file ? (
                    <div className="flex items-center justify-center gap-2 text-teal-600">
                      <FileText className="w-5 h-5" />
                      <span className="text-sm font-medium">{file.name}</span>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">Click to upload PDF, DOC, or DOCX</p>
                    </>
                  )}
                </label>
              </div>
            </div>
            <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Application
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
