import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tag, Clock, Download, Upload } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SkillAssessmentProps {
  user: any;
  profile: any;
  discipline?: string;
}

export default function SkillAssessment({ user, profile, discipline }: SkillAssessmentProps) {
  const [assessmentStatus, setAssessmentStatus] = useState<string>("not_started");
  const [assessmentScore, setAssessmentScore] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentSession, setCurrentSession] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(5400); // 90 minutes in seconds
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadAssessmentStatus();
  }, [profile]);

  const loadAssessmentStatus = async () => {
    if (!profile?.id) return;
    
    try {
      const response = await fetch(`/api/talent/profile/${profile.id}`);
      const talentData = await response.json();
      
      if (talentData.verifiedSkills?.['revit_L1']) {
        const skillData = talentData.verifiedSkills['revit_L1'];
        setAssessmentStatus(skillData.status);
        if (skillData.score) {
          setAssessmentScore(skillData.score);
        }
      }
    } catch (error) {
      console.error("Failed to load assessment status:", error);
    }
  };

  const startAssessment = async () => {
    try {
      const response = await apiRequest("POST", "/api/assessments", {
        userId: user.id,
        assessmentType: "revit_L1",
      });
      
      const session = await response.json();
      setCurrentSession(session);
      setIsModalOpen(true);
      startTimer();
      
      toast({
        title: "Assessment Started",
        description: "You have 90 minutes to complete the assessment.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start assessment",
        variant: "destructive",
      });
    }
  };

  const startTimer = useCallback(() => {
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
  }, [toast]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const downloadFiles = () => {
    if (!currentSession?.downloadUrl) return;
    
    const link = document.createElement('a');
    link.href = currentSession.downloadUrl;
    link.download = 'revit_assessment_files.zip';
    link.click();
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file size (50MB limit)
    if (file.size > 50 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Maximum file size is 50MB. Please select a smaller file.",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Create FormData for multipart upload
      const formData = new FormData();
      formData.append('file', file);

      // Upload with progress tracking
      const xhr = new XMLHttpRequest();
      
      // Track upload progress
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = (e.loaded / e.total) * 100;
          setUploadProgress(Math.round(progress));
        }
      });

      // Handle completion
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

      // Start the upload
      xhr.open('POST', `/api/assessments/${currentSession.id}/upload`);
      xhr.timeout = 10 * 60 * 1000; // 10 minute timeout
      xhr.send(formData);

      // Wait for completion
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
      setSelectedFile(null); // Reset file selection on error
    } finally {
      setIsUploading(false);
    }
  };

  const submitAssessment = async () => {
    if (!currentSession) return;

    try {
      // First, update the session status to submitted_for_review in the database
      await apiRequest("PUT", `/api/assessments/${currentSession.id}`, {
        status: "submitted_for_review"
      });

      setAssessmentStatus("submitted_for_review");
      setIsModalOpen(false);

      toast({
        title: "Assessment Submitted",
        description: "Your assessment has been submitted for review.",
      });

      // Simulate AI review and scoring after 3 seconds
      setTimeout(async () => {
        try {
          const response = await apiRequest("PUT", `/api/assessments/${currentSession.id}/complete`, {});
          const result = await response.json() as { success: boolean; score: number };
          
          if (result.success) {
            setAssessmentStatus("verified");
            setAssessmentScore(result.score);
            
            toast({
              title: "Assessment Completed",
              description: `Your Revit L1 skill has been verified! Score: ${result.score}%`,
            });
          }
        } catch (error) {
          console.error("Failed to complete assessment:", error);
          toast({
            title: "Assessment Failed",
            description: "There was an issue completing your assessment. Please contact support.",
            variant: "destructive",
          });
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

  const getStatusDisplay = () => {
    switch (assessmentStatus) {
      case "verified":
        return (
          <Badge className="bg-green-100 text-green-800 border-green-200">
            <Tag className="h-3 w-3 mr-1" />
            Verified {assessmentScore ? `(${assessmentScore}%)` : ''}
          </Badge>
        );
      case "submitted_for_review":
        return (
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            Submitted for Review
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

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Tag className="h-5 w-5 mr-2 text-green-600" />
            Skill Verification
          </CardTitle>
          <CardDescription>
            Verify your technical skills with hands-on assessments
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border-2 border-border rounded-lg p-4 hover:border-primary transition-colors">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-semibold">Revit: Practical Modelling L1</h3>
                <p className="text-sm text-muted-foreground">90-minute hands-on assessment</p>
              </div>
              <div>{getStatusDisplay()}</div>
            </div>
            
            {assessmentStatus === "not_started" && (
              <Button 
                onClick={startAssessment} 
                className="w-full bg-green-600 hover:bg-green-700"
                data-testid="button-start-assessment"
              >
                Start 90-Minute Assessment
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Revit Practical L1 Assessment</DialogTitle>
            <DialogDescription>
              Complete the modeling tasks within the time limit
            </DialogDescription>
          </DialogHeader>

          {/* Timer */}
          <div className="text-center p-4 bg-destructive/10 rounded-lg mb-6">
            <div className="text-3xl font-bold text-destructive" data-testid="text-assessment-timer">
              {formatTime(timeLeft)}
            </div>
            <p className="text-sm text-muted-foreground">Time remaining</p>
          </div>

          {/* Instructions */}
          <div className="mb-6 p-4 bg-muted rounded-lg">
            <h3 className="font-semibold mb-2">Assessment Instructions:</h3>
            <ol className="list-decimal list-inside space-y-1 text-sm">
              <li>Download the provided project files</li>
              <li>Complete the modeling tasks as specified</li>
              <li>Upload your completed Revit file before time expires</li>
              <li>Ensure all family components are properly placed and constrained</li>
            </ol>
          </div>

          {/* Download Section */}
          <div className="mb-6 p-4 border border-border rounded-lg">
            <h3 className="font-semibold mb-3">1. Download Project Files</h3>
            <Button 
              onClick={downloadFiles} 
              className="flex items-center"
              data-testid="button-download-files"
            >
              <Download className="h-4 w-4 mr-2" />
              Download Assessment Files (5.2 MB)
            </Button>
            <p className="text-sm text-muted-foreground mt-2">
              Download link expires in {formatTime(timeLeft + 300)}
            </p>
          </div>

          {/* Upload Section */}
          <div className="mb-6 p-4 border border-border rounded-lg">
            <h3 className="font-semibold mb-3">2. Upload Completed Work</h3>
            <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
              <input
                type="file"
                accept=".rvt,.rfa"
                onChange={handleFileUpload}
                className="hidden"
                id="assessment-file-upload"
                data-testid="input-file-upload"
              />
              <label htmlFor="assessment-file-upload" className="cursor-pointer">
                <Upload className="h-8 w-8 text-muted-foreground mb-3 mx-auto" />
                <p className="text-lg font-medium">Click to upload your Revit file</p>
                <p className="text-sm text-muted-foreground">Supports .rvt and .rfa files (max 50MB)</p>
              </label>
            </div>
            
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

          {/* Submit Section */}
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
