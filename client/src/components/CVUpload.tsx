import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, Loader2 } from "lucide-react";

interface CVUploadProps {
  profileId: string;
  onUploadSuccess: (url: string) => void;
}

export function CVUpload({ profileId, onUploadSuccess }: CVUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = (file: File) => {
    // Validate file type (PDF, DOC, DOCX)
    const validTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (!validTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF, DOC, or DOCX file",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload a file smaller than 10MB",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    handleUpload(file);
  };

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('cv', file);
      formData.append('profileId', profileId);

      const response = await fetch('/api/talent/cv-upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const data = await response.json();
      
      toast({
        title: "CV uploaded successfully!",
        description: "Now let's build your career digital twin...",
      });
      
      onUploadSuccess(data.cvFileUrl);
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload CV. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setSelectedFile(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelect(file);
        }}
        className="hidden"
        data-testid="input-cv-file"
      />

      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          relative border-2 border-dashed rounded-3xl p-12 text-center transition-all
          ${isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 bg-muted/30'}
        `}
        data-testid="cv-dropzone"
      >
        {isUploading ? (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-12 w-12 text-primary animate-spin" />
            <p className="text-sm text-muted-foreground">Uploading your CV...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6">
            <div className="bg-primary/10 p-6 rounded-full">
              <Upload className="h-12 w-12 text-primary" />
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-2">Upload Your CV</h3>
              <p className="text-sm text-muted-foreground mb-6">
                Drag and drop your resume here, or click the button below
              </p>
            </div>

            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="rounded-full px-8 py-6 text-base font-medium"
              size="lg"
              data-testid="button-upload-cv"
            >
              <Upload className="mr-2 h-5 w-5" />
              Upload Your CV
            </Button>

            <p className="text-xs text-muted-foreground">
              Supported formats: PDF, DOC, DOCX (Max 10MB)
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
