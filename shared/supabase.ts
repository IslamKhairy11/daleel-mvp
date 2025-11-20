import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client (used for authentication integration)
// Use import.meta.env for client-side, process.env for server-side
const supabaseUrl = typeof process !== 'undefined' && process.env 
  ? process.env.SUPABASE_URL 
  : import.meta.env.VITE_SUPABASE_URL;
  
const supabaseAnonKey = typeof process !== 'undefined' && process.env 
  ? process.env.SUPABASE_ANON_KEY 
  : import.meta.env.VITE_SUPABASE_ANON_KEY;

// Only initialize Supabase if credentials are provided
// For now, we're using backend multer uploads instead of direct Supabase Storage
export const supabase = (supabaseUrl && supabaseAnonKey) 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null as any;

// Note: File storage is currently handled locally via multer
// These functions are kept for future Supabase storage integration if needed

// Storage bucket names
export const ASSESSMENT_BUCKET = 'assessment-files';
export const CV_BUCKET = 'cv-files';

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

// Helper function to upload CV file to Supabase Storage
export async function uploadCVFile(
  userId: string,
  fileName: string,
  file: File | Buffer
): Promise<{ url: string; path: string }> {
  const fileExtension = fileName.split('.').pop();
  const filePath = `${userId}/${Date.now()}-${fileName}`;
  
  const { data, error } = await supabase.storage
    .from(CV_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false
    });

  if (error) {
    throw new Error(`Failed to upload CV: ${error.message}`);
  }

  // Get public URL for the uploaded file
  const { data: urlData } = supabase.storage
    .from(CV_BUCKET)
    .getPublicUrl(filePath);

  return {
    url: urlData.publicUrl,
    path: filePath
  };
}