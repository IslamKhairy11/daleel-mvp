import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Zap, Loader2, AlertCircle, CheckCircle2, TrendingUp, ShieldAlert } from "lucide-react";

function RadarChart({ values }: { values: { label: string; value: number }[] }) {
  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const r = 80;
  const levels = 4;
  const n = values.length;

  const getPoint = (i: number, radius: number) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
  };

  const gridPolygons = Array.from({ length: levels }, (_, l) => {
    const lr = (r * (l + 1)) / levels;
    return Array.from({ length: n }, (_, i) => getPoint(i, lr))
      .map((p) => `${p.x},${p.y}`)
      .join(" ");
  });

  const dataPoints = values.map((v, i) => getPoint(i, (v.value / 100) * r));
  const dataPolygon = dataPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[280px] mx-auto">
      {gridPolygons.map((pts, i) => (
        <polygon key={i} points={pts} fill="none" stroke="#e5e7eb" strokeWidth="1" />
      ))}
      {values.map((_, i) => {
        const p = getPoint(i, r);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#e5e7eb" strokeWidth="1" />;
      })}
      <polygon points={dataPolygon} fill="rgba(13,148,136,0.2)" stroke="#0d9488" strokeWidth="2" />
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="4" fill="#0d9488" />
      ))}
      {values.map((v, i) => {
        const p = getPoint(i, r + 20);
        return (
          <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" className="text-[10px] fill-gray-600">
            {v.label}
          </text>
        );
      })}
    </svg>
  );
}

export default function CandidateDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { toast } = useToast();

  const { data: candidate, isLoading } = useQuery<any>({
    queryKey: ["/api/candidates", id],
  });

  const { data: profile, isLoading: profileLoading } = useQuery<any>({
    queryKey: ["/api/candidates", id, "profile"],
    enabled: !!id,
  });

  const { data: justification, isLoading: justLoading } = useQuery<any>({
    queryKey: ["/api/candidates", id, "justification"],
    enabled: !!id,
  });

  const scoreMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/candidates/${id}/score`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/candidates", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/candidates", id, "justification"] });
      toast({ title: "Scoring complete" });
    },
    onError: (e: Error) => {
      toast({ title: "Scoring failed", description: e.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-8 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center">
        <AlertCircle className="w-12 h-12 mx-auto text-gray-400 mb-4" />
        <p className="text-gray-500">Candidate not found</p>
        <Link href="/employer/dashboard">
          <Button variant="outline" className="mt-4">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const renderSection = (title: string, data: any) => {
    if (!data) return null;
    if (Array.isArray(data)) {
      return (
        <div className="mb-6">
          <h4 className="font-semibold text-gray-900 mb-2">{title}</h4>
          <div className="flex flex-wrap gap-2">
            {data.map((item: any, i: number) => (
              <Badge key={i} variant="secondary" className="bg-teal-50 text-teal-700 border-0">
                {typeof item === "string" ? item : JSON.stringify(item)}
              </Badge>
            ))}
          </div>
        </div>
      );
    }
    if (typeof data === "object") {
      return (
        <div className="mb-6">
          <h4 className="font-semibold text-gray-900 mb-2">{title}</h4>
          <div className="bg-gray-50 rounded-lg p-4 space-y-2">
            {Object.entries(data).map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm">
                <span className="text-gray-500 capitalize">{k.replace(/_/g, " ")}</span>
                <span className="text-gray-900">{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="mb-6">
        <h4 className="font-semibold text-gray-900 mb-2">{title}</h4>
        <p className="text-gray-700">{String(data)}</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
          <Link href="/employer/dashboard">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
            </Button>
          </Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="mb-6">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{candidate.name}</h1>
              <p className="text-gray-500">{candidate.email}</p>
              <div className="mt-2">
                {candidate.parsed_status === "parsed" ? (
                  <Badge className="bg-green-100 text-green-700 border-0">Parsed</Badge>
                ) : candidate.parsed_status === "error" ? (
                  <Badge variant="destructive">Error</Badge>
                ) : (
                  <Badge variant="secondary">Pending</Badge>
                )}
              </div>
            </div>
            <Button
              className="bg-teal-600 hover:bg-teal-700"
              disabled={scoreMutation.isPending || candidate.parsed_status !== "parsed"}
              onClick={() => scoreMutation.mutate()}
            >
              {scoreMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Zap className="w-4 h-4 mr-2" />}
              Score Candidate
            </Button>
          </CardContent>
        </Card>

        <Tabs defaultValue="profile">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="scores">Scores</TabsTrigger>
            <TabsTrigger value="justification">Justification Report</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Card>
              <CardContent className="p-6">
                {profileLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
                  </div>
                ) : !profile ? (
                  <p className="text-gray-500 text-center py-8">No profile data available. CV may not be parsed yet.</p>
                ) : (
                  <>
                    {profile.years_experience && renderSection("Years of Experience", profile.years_experience)}
                    {profile.last_employer && renderSection("Last Employer", profile.last_employer)}
                    {profile.last_position && renderSection("Last Position", profile.last_position)}
                    {profile.education_json && renderSection("Education", profile.education_json)}
                    {profile.experience_json && renderSection("Experience", profile.experience_json)}
                    {profile.skills_json && renderSection("Skills", profile.skills_json)}
                    {profile.tools_json && renderSection("Tools", profile.tools_json)}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="scores">
            <Card>
              <CardContent className="p-6">
                {justLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : !justification ? (
                  <p className="text-gray-500 text-center py-8">No scores yet. Run scoring first.</p>
                ) : (
                  <div className="space-y-8">
                    <div className="text-center">
                      <p className="text-sm text-gray-500 mb-1">Final Potential Score</p>
                      <p className="text-5xl font-bold text-teal-600">
                        {Number(justification.final_potential_score || 0).toFixed(1)}
                      </p>
                    </div>
                    <Separator />
                    <RadarChart
                      values={[
                        { label: "Technical", value: Number(justification.technical_score || 0) },
                        { label: "Cognitive", value: Number(justification.cognitive_score || 0) },
                        { label: "Behavioral", value: Number(justification.behavioral_alignment || 0) },
                        { label: "Experience", value: Number(justification.experience_depth || 0) },
                      ]}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { label: "Technical", value: justification.technical_score },
                        { label: "Cognitive", value: justification.cognitive_score },
                        { label: "Behavioral", value: justification.behavioral_alignment },
                        { label: "Experience", value: justification.experience_depth },
                      ].map((d) => (
                        <div key={d.label} className="bg-gray-50 rounded-lg p-4">
                          <p className="text-sm text-gray-500">{d.label}</p>
                          <p className="text-2xl font-bold text-gray-900">{Number(d.value || 0).toFixed(1)}</p>
                          <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                            <div
                              className="bg-teal-500 h-2 rounded-full"
                              style={{ width: `${Math.min(Number(d.value || 0), 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="justification">
            <Card>
              <CardContent className="p-6">
                {justLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : !justification?.justification_json ? (
                  <p className="text-gray-500 text-center py-8">No justification report available. Run scoring first.</p>
                ) : (
                  <div className="space-y-6">
                    {justification.justification_json.recommendation && (
                      <div className="bg-teal-50 border border-teal-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <CheckCircle2 className="w-5 h-5 text-teal-600" />
                          <h4 className="font-semibold text-teal-800">Recommendation</h4>
                        </div>
                        <p className="text-teal-700">{justification.justification_json.recommendation}</p>
                      </div>
                    )}

                    {justification.justification_json.confidence_level && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">Confidence Level</h4>
                        <Badge className="bg-blue-100 text-blue-700 border-0">
                          {justification.justification_json.confidence_level}
                        </Badge>
                      </div>
                    )}

                    {justification.justification_json.evidence_summary?.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-3">Evidence Summary</h4>
                        <div className="space-y-2">
                          {justification.justification_json.evidence_summary.map((e: any, i: number) => (
                            <div key={i} className="bg-gray-50 rounded-lg p-3">
                              {typeof e === "string" ? (
                                <p className="text-gray-700 text-sm">{e}</p>
                              ) : (
                                <div>
                                  {e.category && <p className="font-medium text-gray-900 text-sm">{e.category}</p>}
                                  {e.evidence && <p className="text-gray-600 text-sm">{e.evidence}</p>}
                                  {e.description && <p className="text-gray-600 text-sm">{e.description}</p>}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {justification.justification_json.risk_factors?.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <ShieldAlert className="w-5 h-5 text-amber-500" />
                          <h4 className="font-semibold text-gray-900">Risk Factors</h4>
                        </div>
                        <ul className="space-y-1">
                          {justification.justification_json.risk_factors.map((r: string, i: number) => (
                            <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                              <span className="text-amber-500 mt-1">•</span> {r}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {justification.justification_json.growth_indicators?.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <TrendingUp className="w-5 h-5 text-green-500" />
                          <h4 className="font-semibold text-gray-900">Growth Indicators</h4>
                        </div>
                        <ul className="space-y-1">
                          {justification.justification_json.growth_indicators.map((g: string, i: number) => (
                            <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                              <span className="text-green-500 mt-1">•</span> {g}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
