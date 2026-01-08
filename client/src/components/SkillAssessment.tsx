import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tag, Clock, Download, Upload, CheckCircle2, Box, PenTool, GitMerge, Wind, Zap, Building, Calendar, Layers, Workflow, Award } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ASSESSMENT_TYPES, getAssessmentsForDiscipline, getAssessmentById, formatDuration, AssessmentType } from "@/lib/assessmentTypes";

interface SkillAssessmentProps {
  user: any;
  profile: any;
  discipline?: string;
}

const iconMap: Record<string, any> = {
  Box,
  PenTool,
  GitMerge,
  Wind,
  Zap,
  Building,
  Calendar,
  Layers,
  Workflow,
};

export default function SkillAssessment({ user, profile, discipline }: SkillAssessmentProps) {
  const [verifiedSkills, setVerifiedSkills] = useState<Record<string, any>>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentSession, setCurrentSession] = useState<any>(null);
  const [selectedAssessment, setSelectedAssessment] = useState<AssessmentType | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const { toast } = useToast();

  const availableAssessments = discipline 
    ? getAssessmentsForDiscipline(discipline) 
    : ASSESSMENT_TYPES;

  useEffect(() => {
    loadAssessmentStatus();
  }, [profile]);

  const loadAssessmentStatus = async () => {
    if (!profile?.id) return;
    
    try {
      const response = await fetch(`/api/talent/profile/${profile.id}`);
      const talentData = await response.json();
      
      if (talentData.verifiedSkills) {
        setVerifiedSkills(talentData.verifiedSkills);
      }
    } catch (error) {
      console.error("Failed to load assessment status:", error);
    }
  };

  const startAssessment = async (assessment: AssessmentType) => {
    try {
      const response = await apiRequest("POST", "/api/assessments", {
        userId: user.id,
        assessmentType: assessment.id,
      });
      
      const session = await response.json();
      setCurrentSession(session);
      setSelectedAssessment(assessment);
      setTimeLeft(assessment.duration * 60);
      setIsModalOpen(true);
      
      toast({
        title: "Assessment Started",
        description: `You have ${formatDuration(assessment.duration)} to complete the assessment.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start assessment",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (!isModalOpen || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          toast({
            title: "Time Expired",
            description: "Assessment time has expired. You can no longer submit.",
            variant: "destructive",
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isModalOpen, toast]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const downloadFiles = () => {
    if (!currentSession?.downloadUrl) {
      toast({
        title: "Download Ready",
        description: "Assessment files would be downloaded here. (Demo mode)",
      });
      return;
    }
    
    const link = document.createElement('a');
    link.href = currentSession.downloadUrl;
    link.download = `${selectedAssessment?.id}_assessment_files.zip`;
    link.click();
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedAssessment) return;

    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    const allowedTypes = selectedAssessment.fileTypes.map(t => t.toLowerCase());
    
    if (!allowedTypes.includes(fileExtension)) {
      toast({
        title: "Invalid File Type",
        description: `Please upload a file with one of these extensions: ${selectedAssessment.fileTypes.join(", ")}`,
        variant: "destructive",
      });
      event.target.value = '';
      return;
    }

    const maxSize = selectedAssessment.maxFileSize * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: "File Too Large",
        description: `Maximum file size is ${selectedAssessment.maxFileSize}MB. Please select a smaller file.`,
        variant: "destructive",
      });
      event.target.value = '';
      return;
    }

    setSelectedFile(file);
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const xhr = new XMLHttpRequest();
      
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = (e.loaded / e.total) * 100;
          setUploadProgress(Math.round(progress));
        }
      });

      const uploadPromise = new Promise<void>((resolve, reject) => {
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
          } else {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Upload failed due to network error'));
        });

        xhr.addEventListener('timeout', () => {
          reject(new Error('Upload timed out'));
        });
      });

      xhr.open('POST', `/api/assessments/${currentSession.id}/upload`);
      xhr.timeout = 10 * 60 * 1000;
      xhr.send(formData);

      await uploadPromise;

      toast({
        title: "File Uploaded",
        description: "Your assessment file has been uploaded successfully.",
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Failed to upload file. Please try again.",
        variant: "destructive",
      });
      setSelectedFile(null);
    } finally {
      setIsUploading(false);
    }
  };

  const submitAssessment = async () => {
    if (!currentSession || !selectedAssessment) return;

    try {
      await apiRequest("PUT", `/api/assessments/${currentSession.id}`, {
        status: "submitted_for_review"
      });

      setVerifiedSkills(prev => ({
        ...prev,
        [selectedAssessment.id]: { status: "submitted_for_review" }
      }));
      setIsModalOpen(false);

      toast({
        title: "Assessment Submitted",
        description: "Your assessment has been submitted for review.",
      });

      setTimeout(async () => {
        try {
          const response = await apiRequest("PUT", `/api/assessments/${currentSession.id}/complete`, {});
          const result = await response.json() as { success: boolean; score: number };
          
          if (result.success) {
            setVerifiedSkills(prev => ({
              ...prev,
              [selectedAssessment.id]: { status: "verified", score: result.score }
            }));
            
            toast({
              title: "Assessment Completed",
              description: `Your ${selectedAssessment.shortName} skill has been verified! Score: ${result.score}%`,
            });
          }
        } catch (error) {
          console.error("Failed to complete assessment:", error);
        }
      }, 3000);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit assessment",
        variant: "destructive",
      });
    }
  };

  const getSkillStatus = (assessmentId: string) => {
    return verifiedSkills[assessmentId]?.status || "not_started";
  };

  const getSkillScore = (assessmentId: string) => {
    return verifiedSkills[assessmentId]?.score;
  };

  const getStatusBadge = (status: string, score?: number) => {
    switch (status) {
      case "verified":
        return (
          <Badge className="bg-green-100 text-green-800 border-green-200">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Verified {score ? `(${score}%)` : ''}
          </Badge>
        );
      case "submitted_for_review":
        return (
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            Under Review
          </Badge>
        );
      case "in_progress":
        return (
          <Badge variant="outline" className="border-yellow-500 text-yellow-700">
            <Clock className="h-3 w-3 mr-1" />
            In Progress
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            Not Started
          </Badge>
        );
    }
  };

  const verifiedCount = Object.values(verifiedSkills).filter((s: any) => s.status === "verified").length;
  const totalAvailable = availableAssessments.length;

  const categories = [
    { id: "all", label: "All" },
    { id: "software", label: "Software" },
    { id: "coordination", label: "Coordination" },
    { id: "design", label: "Design" },
    { id: "management", label: "Management" },
  ];

  const filteredAssessments = activeCategory === "all" 
    ? availableAssessments 
    : availableAssessments.filter(a => a.category === activeCategory);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center">
                <Award className="h-5 w-5 mr-2 text-green-600" />
                Skill Verification
              </CardTitle>
              <CardDescription>
                Verify your technical skills with hands-on assessments
              </CardDescription>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-green-600">{verifiedCount}/{totalAvailable}</div>
              <div className="text-xs text-muted-foreground">Skills Verified</div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4 flex-wrap">
            {categories.map(cat => (
              <Button
                key={cat.id}
                variant={activeCategory === cat.id ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveCategory(cat.id)}
                data-testid={`button-category-${cat.id}`}
              >
                {cat.label}
              </Button>
            ))}
          </div>

          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-3">
              {filteredAssessments.map((assessment) => {
                const IconComponent = iconMap[assessment.icon] || Box;
                const status = getSkillStatus(assessment.id);
                const score = getSkillScore(assessment.id);
                
                return (
                  <div 
                    key={assessment.id}
                    className="border rounded-lg p-4 hover:border-primary transition-colors"
                    data-testid={`assessment-card-${assessment.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1">
                        <div className="p-2 bg-primary/10 rounded-lg">
                          <IconComponent className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-sm">{assessment.name}</h3>
                          <p className="text-xs text-muted-foreground mt-1">{assessment.description}</p>
                          <div className="flex items-center gap-3 mt-2">
                            <Badge variant="outline" className="text-xs">
                              <Clock className="h-3 w-3 mr-1" />
                              {formatDuration(assessment.duration)}
                            </Badge>
                            <Badge variant="outline" className="text-xs capitalize">
                              {assessment.category}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {assessment.level}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {getStatusBadge(status, score)}
                        {status === "not_started" && (
                          <Button 
                            size="sm"
                            onClick={() => startAssessment(assessment)}
                            className="bg-green-600 hover:bg-green-700"
                            data-testid={`button-start-${assessment.id}`}
                          >
                            Start
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedAssessment?.name}</DialogTitle>
            <DialogDescription>
              {selectedAssessment?.description}
            </DialogDescription>
          </DialogHeader>

          <div className="text-center p-4 bg-destructive/10 rounded-lg mb-6">
            <div className="text-3xl font-bold text-destructive" data-testid="text-assessment-timer">
              {formatTime(timeLeft)}
            </div>
            <p className="text-sm text-muted-foreground">Time remaining</p>
          </div>

          <div className="mb-6 p-4 bg-muted rounded-lg">
            <h3 className="font-semibold mb-2">Assessment Instructions:</h3>
            <ol className="list-decimal list-inside space-y-1 text-sm">
              {selectedAssessment?.instructions.map((instruction, index) => (
                <li key={index}>{instruction}</li>
              ))}
            </ol>
          </div>

          <div className="mb-6 p-4 border border-border rounded-lg">
            <h3 className="font-semibold mb-3">1. Download Project Files</h3>
            <Button 
              onClick={downloadFiles} 
              className="flex items-center"
              data-testid="button-download-files"
            >
              <Download className="h-4 w-4 mr-2" />
              Download Assessment Files
            </Button>
            <p className="text-sm text-muted-foreground mt-2">
              Download link expires when the timer ends
            </p>
          </div>

          <div className="mb-6 p-4 border border-border rounded-lg">
            <h3 className="font-semibold mb-3">2. Upload Completed Work</h3>
            <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
              <input
                type="file"
                accept={selectedAssessment?.fileTypes.join(",")}
                onChange={handleFileUpload}
                className="hidden"
                id="assessment-file-upload"
                data-testid="input-file-upload"
              />
              <label htmlFor="assessment-file-upload" className="cursor-pointer">
                <Upload className="h-8 w-8 text-muted-foreground mb-3 mx-auto" />
                <p className="text-lg font-medium">Click to upload your file</p>
                <p className="text-sm text-muted-foreground">
                  Supports {selectedAssessment?.fileTypes.join(", ")} files (max {selectedAssessment?.maxFileSize}MB)
                </p>
              </label>
            </div>
            
            {selectedFile && !isUploading && (
              <div className="mt-3 p-2 bg-green-50 dark:bg-green-950 rounded flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span className="text-sm text-green-700 dark:text-green-300">{selectedFile.name}</span>
              </div>
            )}
            
            {isUploading && (
              <div className="mt-4">
                <div className="flex justify-between text-sm mb-1">
                  <span>Uploading...</span>
                  <span data-testid="text-upload-progress">{Math.round(uploadProgress)}%</span>
                </div>
                <Progress value={uploadProgress} className="w-full" />
              </div>
            )}
          </div>

          <div className="flex justify-between items-center">
            <Button 
              variant="ghost" 
              onClick={() => setIsModalOpen(false)}
              data-testid="button-close-assessment"
            >
              Exit Assessment
            </Button>
            
            <Button 
              onClick={submitAssessment}
              disabled={!selectedFile || timeLeft <= 0}
              className="bg-green-600 hover:bg-green-700"
              data-testid="button-submit-assessment"
            >
              Submit Assessment
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
