import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Upload, CheckCircle, FileText, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const AEC_TOOLS = [
  "Revit", "AutoCAD", "Navisworks", "BIM 360", "Tekla", "Etabs", "SAP2000",
  "Robot Structural", "MagiCAD", "Dialux", "Primavera P6", "MS Project",
  "Solibri", "Bluebeam", "SketchUp", "Rhino", "Grasshopper", "Dynamo",
  "Civil 3D", "Bentley", "ArchiCAD", "Lumion", "Enscape", "ACC"
];

const PROJECT_TYPES = [
  "Residential", "Commercial", "Healthcare", "Educational", "Industrial",
  "Infrastructure", "Mixed-use", "Hospitality", "Data Centers", "Airports",
  "Sports Facilities", "Government", "Retail", "High-rise"
];

export default function IntakePage() {
  const params = useParams<{ slug: string }>();
  const { toast } = useToast();
  const [campaign, setCampaign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [cvFileUrl, setCvFileUrl] = useState("");
  const [parsedCv, setParsedCv] = useState<any>(null);

  const [confirmedData, setConfirmedData] = useState({
    fullName: "",
    graduationYear: "",
    university: "",
    discipline: "",
    generalGrade: "",
    lastEmployer: "",
    lastPosition: "",
  });

  const [intakeResponses, setIntakeResponses] = useState({
    yearsExperience: "",
    currentRole: "",
    toolsUsed: [] as string[],
    projectTypes: [] as string[],
    scenarioAnswer: "",
  });

  const [contactInfo, setContactInfo] = useState({ email: "", phone: "" });

  useEffect(() => {
    fetchCampaign();
  }, [params.slug]);

  const fetchCampaign = async () => {
    try {
      const res = await fetch(`/api/intake/${params.slug}`);
      if (!res.ok) {
        setError("This hiring campaign is no longer accepting applications.");
        return;
      }
      const data = await res.json();
      setCampaign(data);
    } catch {
      setError("Failed to load campaign.");
    } finally {
      setLoading(false);
    }
  };

  const handleCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("cv", file);

    try {
      const res = await fetch(`/api/intake/${params.slug}/upload-cv`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();

      setCvFileUrl(data.cvFileUrl);
      if (data.parsedCv) {
        setParsedCv(data.parsedCv);
        setConfirmedData({
          fullName: data.parsedCv.fullName || "",
          graduationYear: data.parsedCv.graduationYear?.toString() || "",
          university: data.parsedCv.university || "",
          discipline: data.parsedCv.discipline || "",
          generalGrade: data.parsedCv.generalGrade || "",
          lastEmployer: data.parsedCv.lastEmployer || "",
          lastPosition: data.parsedCv.lastPosition || "",
        });
        setContactInfo(prev => ({ ...prev }));
      }
      setStep(2);
      toast({ title: "CV uploaded successfully", description: "Please review the extracted information below." });
    } catch {
      toast({ title: "Upload failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!contactInfo.email || !confirmedData.fullName) {
      toast({ title: "Missing information", description: "Please provide your name and email.", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/intake/${params.slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: confirmedData.fullName,
          email: contactInfo.email,
          phone: contactInfo.phone,
          cvFileUrl,
          parsedCv,
          confirmedData: {
            ...confirmedData,
            graduationYear: confirmedData.graduationYear ? parseInt(confirmedData.graduationYear) : null,
          },
          intakeResponses: {
            ...intakeResponses,
            yearsExperience: intakeResponses.yearsExperience ? parseInt(intakeResponses.yearsExperience) : null,
          },
        }),
      });

      if (!res.ok) throw new Error("Submission failed");
      setSubmitted(true);
    } catch {
      toast({ title: "Submission failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-gray-600">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Submitted!</h2>
            <p className="text-gray-600 mb-4">
              Thank you for applying to <strong>{campaign?.title}</strong>. 
              Your application has been received and is being reviewed.
            </p>
            <p className="text-sm text-gray-500">
              If you are shortlisted, you may be invited for further evaluation. 
              We will contact you at {contactInfo.email}.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-teal-600 text-white py-6">
        <div className="max-w-2xl mx-auto px-4">
          <h1 className="text-2xl font-bold">{campaign?.title}</h1>
          <p className="text-teal-100 mt-1">
            {campaign?.discipline?.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())} 
            {campaign?.location && ` · ${campaign.location}`}
          </p>
          {campaign?.description && <p className="text-teal-50 mt-2 text-sm">{campaign.description}</p>}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-500 mb-2">
            <span>Step {step} of 4</span>
            <span>{step === 1 ? "Upload CV" : step === 2 ? "Confirm Info" : step === 3 ? "Quick Questions" : "Review & Submit"}</span>
          </div>
          <Progress value={(step / 4) * 100} className="h-2" />
        </div>

        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-teal-600" />
                Upload Your CV
              </CardTitle>
              <CardDescription>We'll extract key information to speed up your application.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                {uploading ? (
                  <div>
                    <Loader2 className="h-10 w-10 animate-spin text-teal-600 mx-auto mb-3" />
                    <p className="text-gray-600">Uploading and analyzing your CV...</p>
                    <p className="text-sm text-gray-400 mt-1">This may take a moment</p>
                  </div>
                ) : (
                  <div>
                    <FileText className="h-10 w-10 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600 mb-4">Drop your CV here or click to browse</p>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleCvUpload}
                      className="hidden"
                      id="cv-upload"
                    />
                    <label htmlFor="cv-upload">
                      <Button asChild variant="default" className="bg-teal-600 hover:bg-teal-700 cursor-pointer">
                        <span>Choose File (PDF, DOC, DOCX)</span>
                      </Button>
                    </label>
                  </div>
                )}
              </div>
              <div className="mt-4 flex justify-between">
                <p className="text-xs text-gray-400">Max 10MB</p>
                <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                  Skip - enter manually
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Confirm Your Information</CardTitle>
              <CardDescription>
                {parsedCv ? "We extracted the following from your CV. Please verify and correct any errors." : "Please fill in your details."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label>Full Name *</Label>
                  <Input value={confirmedData.fullName} onChange={e => setConfirmedData({ ...confirmedData, fullName: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input type="email" value={contactInfo.email} onChange={e => setContactInfo({ ...contactInfo, email: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input value={contactInfo.phone} onChange={e => setContactInfo({ ...contactInfo, phone: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>University</Label>
                  <Input value={confirmedData.university} onChange={e => setConfirmedData({ ...confirmedData, university: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Graduation Year</Label>
                  <Input type="number" value={confirmedData.graduationYear} onChange={e => setConfirmedData({ ...confirmedData, graduationYear: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Discipline</Label>
                  <Input value={confirmedData.discipline} onChange={e => setConfirmedData({ ...confirmedData, discipline: e.target.value })} placeholder="e.g. Mechanical Engineering" />
                </div>
                <div className="space-y-2">
                  <Label>Grade (if applicable)</Label>
                  <Input value={confirmedData.generalGrade} onChange={e => setConfirmedData({ ...confirmedData, generalGrade: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Last Employer</Label>
                  <Input value={confirmedData.lastEmployer} onChange={e => setConfirmedData({ ...confirmedData, lastEmployer: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Last Position</Label>
                  <Input value={confirmedData.lastPosition} onChange={e => setConfirmedData({ ...confirmedData, lastPosition: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                <Button onClick={() => setStep(3)} className="bg-teal-600 hover:bg-teal-700" disabled={!confirmedData.fullName || !contactInfo.email}>
                  Continue
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Quick Questions</CardTitle>
              <CardDescription>Just a few questions to help us understand your experience (2-3 minutes).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Years of Experience *</Label>
                  <Input type="number" value={intakeResponses.yearsExperience} onChange={e => setIntakeResponses({ ...intakeResponses, yearsExperience: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Current Role *</Label>
                  <Input value={intakeResponses.currentRole} onChange={e => setIntakeResponses({ ...intakeResponses, currentRole: e.target.value })} placeholder="e.g. Senior MEP Engineer" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Tools & Software You Use</Label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {AEC_TOOLS.map(tool => (
                    <label key={tool} className="flex items-center gap-2 text-sm cursor-pointer">
                      <Checkbox
                        checked={intakeResponses.toolsUsed.includes(tool)}
                        onCheckedChange={(checked) => {
                          setIntakeResponses({
                            ...intakeResponses,
                            toolsUsed: checked 
                              ? [...intakeResponses.toolsUsed, tool]
                              : intakeResponses.toolsUsed.filter(t => t !== tool)
                          });
                        }}
                      />
                      {tool}
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Project Types You've Worked On</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PROJECT_TYPES.map(pt => (
                    <label key={pt} className="flex items-center gap-2 text-sm cursor-pointer">
                      <Checkbox
                        checked={intakeResponses.projectTypes.includes(pt)}
                        onCheckedChange={(checked) => {
                          setIntakeResponses({
                            ...intakeResponses,
                            projectTypes: checked
                              ? [...intakeResponses.projectTypes, pt]
                              : intakeResponses.projectTypes.filter(t => t !== pt)
                          });
                        }}
                      />
                      {pt}
                    </label>
                  ))}
                </div>
              </div>

              {campaign?.scenarioQuestion && (
                <div className="space-y-2">
                  <Label>Scenario Question</Label>
                  <p className="text-sm text-gray-600 mb-2">{campaign.scenarioQuestion}</p>
                  <Textarea
                    value={intakeResponses.scenarioAnswer}
                    onChange={e => setIntakeResponses({ ...intakeResponses, scenarioAnswer: e.target.value })}
                    placeholder="Your answer..."
                    rows={4}
                  />
                </div>
              )}

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
                <Button onClick={() => setStep(4)} className="bg-teal-600 hover:bg-teal-700" disabled={!intakeResponses.yearsExperience || !intakeResponses.currentRole}>
                  Review & Submit
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>Review Your Application</CardTitle>
              <CardDescription>Please review your information before submitting.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="font-medium text-gray-500">Name:</span> {confirmedData.fullName}</div>
                  <div><span className="font-medium text-gray-500">Email:</span> {contactInfo.email}</div>
                  <div><span className="font-medium text-gray-500">University:</span> {confirmedData.university || "—"}</div>
                  <div><span className="font-medium text-gray-500">Graduation:</span> {confirmedData.graduationYear || "—"}</div>
                  <div><span className="font-medium text-gray-500">Discipline:</span> {confirmedData.discipline || "—"}</div>
                  <div><span className="font-medium text-gray-500">Experience:</span> {intakeResponses.yearsExperience} years</div>
                  <div><span className="font-medium text-gray-500">Current Role:</span> {intakeResponses.currentRole}</div>
                  <div><span className="font-medium text-gray-500">Last Employer:</span> {confirmedData.lastEmployer || "—"}</div>
                </div>
                {intakeResponses.toolsUsed.length > 0 && (
                  <div className="text-sm">
                    <span className="font-medium text-gray-500">Tools:</span>{" "}
                    {intakeResponses.toolsUsed.join(", ")}
                  </div>
                )}
                {intakeResponses.projectTypes.length > 0 && (
                  <div className="text-sm">
                    <span className="font-medium text-gray-500">Project Types:</span>{" "}
                    {intakeResponses.projectTypes.join(", ")}
                  </div>
                )}
              </div>
              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(3)}>Back</Button>
                <Button onClick={handleSubmit} className="bg-teal-600 hover:bg-teal-700" disabled={submitting}>
                  {submitting ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Submitting...</> : "Submit Application"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
