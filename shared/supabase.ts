import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client (used for authentication integration)
export const supabase = createClient(
  process.env.SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY
);

// Note: File storage is currently handled locally via multer
// These functions are kept for future Supabase storage integration if needed

// Storage bucket name for assessment files
export const ASSESSMENT_BUCKET = 'assessment-files';

// Helper function to upload file to Supabase Storage (currently unused)
export async function uploadAssessmentFile(
  sessionId: string,
  fileName: string,
  file: File | Buffer
): Promise<{ url: string; path: string }> {
  const fileExtension = fileName.split('.').pop();
  const filePath = `${sessionId}/${Date.now()}-${fileName}`;
  
  const { data, error } = await supabase.storage
    .from(ASSESSMENT_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false
    });

  if (error) {
    throw new Error(`Failed to upload file: ${error.message}`);
  }

  // Get public URL for the uploaded file
  const { data: urlData } = supabase.storage
    .from(ASSESSMENT_BUCKET)
    .getPublicUrl(filePath);

  return {
    url: urlData.publicUrl,
    path: filePath
  };
}

// Helper function to create presigned URL for file upload (currently unused)
export async function createPresignedUploadUrl(
  sessionId: string,
  fileName: string,
  expiresIn: number = 3600
): Promise<{ uploadUrl: string; filePath: string }> {
  const fileExtension = fileName.split('.').pop();
  const filePath = `${sessionId}/${Date.now()}-${fileName}`;
  
  const { data, error } = await supabase.storage
    .from(ASSESSMENT_BUCKET)
    .createSignedUploadUrl(filePath);

  if (error) {
    throw new Error(`Failed to create upload URL: ${error.message}`);
  }

  return {
    uploadUrl: data.signedUrl,
    filePath
  };
}