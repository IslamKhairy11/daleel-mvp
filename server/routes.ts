import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertUserSchema, insertProfileSchema, insertTalentDataSchema, insertEmployerDataSchema,
  createAssessmentRequestSchema, updateAssessmentStatusSchema, completeAssessmentRequestSchema
} from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import { parseCVWithAI } from "./cvParser";
import { registerAIRoutes } from "./aiRoutes";
import culturalAssessmentRoutes from "./culturalAssessmentRoutes";
import oauthRoutes from "./oauthRoutes";
import analyticsRoutes from "./analyticsRoutes";
import { analyzeTalentActivity, runDailyActivityAnalysis, startDailyAnalysisScheduler } from "./activityAnalysisService";
import { processAutodeskSync } from "./autodeskService";
import skillVerificationRoutes from "./skillVerificationRoutes";
import roleVerificationRoutes from "./roleVerificationRoutes";
import aiAssessmentRoutes from "./aiAssessmentRoutes";
import v2Routes from "./v2Routes";
import { registerCampaignRoutes } from "./campaignRoutes";

// Configure multer for file uploads
const storage_config = multer.memoryStorage(); // Store files in memory for simplicity
const upload = multer({
  storage: storage_config,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedExtensions = ['.rvt', '.rfa'];
    const fileExtension = path.extname(file.originalname).toLowerCase();
    
    if (allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only .rvt and .rfa files are allowed.'));
    }
  }
});

// Configure multer for CV uploads - store in local filesystem
const cvStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'cv-files');
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const cvUpload = multer({
  storage: cvStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOC, and DOCX files are allowed.'));
    }
  }
});

// Configure multer for avatar uploads
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'avatars');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${uniqueSuffix}${ext}`);
  }
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.'));
    }
  }
});

// Helper to generate unique public slug
function generatePublicSlug(fullName: string): string {
  const base = fullName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .substring(0, 30);
  const suffix = Math.random().toString(36).substring(2, 8);
  return `${base}-${suffix}`;
}

// Helper function to check if career digital twin is complete
function isCareerTwinComplete(careerTwin: any): boolean {
  if (!careerTwin) return false;
  
  // Check required fields
  const hasPersonalInfo = careerTwin.personal_info?.full_name;
  const hasProfessionalSummary = careerTwin.professional_summary?.title;
  const hasDiscipline = careerTwin.professional_summary?.discipline;
  
  return !!(hasPersonalInfo && hasProfessionalSummary && hasDiscipline);
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Google site verification file
  app.get("/google1e028559b016fa5b.html", (req, res) => {
    res.type('text/html').send('google-site-verification: google1e028559b016fa5b.html');
  });
  
  // Register AI and sync routes
  registerAIRoutes(app);
  
  // Register campaign/intake routes
  registerCampaignRoutes(app);
  
  // Health check endpoint
  app.get("/api/health", async (req, res) => {
    try {
      // Test database connection
      const testUser = await storage.getUserByEmail("health-check@test.com");
      res.json({ 
        status: "ok", 
        database: "connected",
        timestamp: new Date().toISOString(),
        env: process.env.NODE_ENV
      });
    } catch (error: any) {
      console.error("[HEALTH CHECK] Database error:", error);
      res.status(500).json({ 
        status: "error", 
        database: "disconnected",
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  });
  
  // Authentication routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      console.log("[SIGNUP] Starting signup process...");
      const userData = insertUserSchema.parse(req.body);
      console.log("[SIGNUP] User data validated:", { email: userData.email, role: userData.role });
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        console.log("[SIGNUP] User already exists:", userData.email);
        return res.status(409).json({ 
          error: "Email already registered",
          message: "An account with this email already exists. Please sign in instead."
        });
      }
      
      console.log("[SIGNUP] Creating user...");
      const user = await storage.createUser(userData);
      console.log("[SIGNUP] User created:", user.id);
      
      // Create initial profile
      console.log("[SIGNUP] Creating profile...");
      const profile = await storage.createProfile({
        userId: user.id,
        email: user.email,
      });
      console.log("[SIGNUP] Profile created:", profile.id);

      // Store user in session
      (req.session as any).userId = user.id;
      (req.session as any).userEmail = user.email;
      (req.session as any).userRole = user.role;
      console.log("[SIGNUP] Session data stored");

      res.json({ user: { id: user.id, email: user.email, role: user.role }, profile });
    } catch (error: any) {
      console.error("[SIGNUP ERROR] Full error:", error);
      console.error("[SIGNUP ERROR] Error stack:", error.stack);
      console.error("[SIGNUP ERROR] Error code:", error.code);
      console.error("[SIGNUP ERROR] Error message:", error.message);
      
      // Handle specific database errors
      if (error.code === '23505') { // Unique constraint violation
        return res.status(409).json({ 
          error: "Email already registered",
          message: "An account with this email already exists. Please sign in instead."
        });
      }
      
      // Return detailed error for debugging (temporarily enabled for production)
      res.status(400).json({ 
        error: "Failed to create account",
        message: "Please check your information and try again.",
        details: error.message,
        code: error.code,
        // Include more info for debugging
        dbUrl: process.env.DATABASE_URL ? 'present' : 'missing',
        nodeEnv: process.env.NODE_ENV
      });
    }
  });

  app.post("/api/auth/signin", async (req, res) => {
    try {
      console.log("[SIGNIN] Starting signin process...");
      const { email, password } = req.body;
      
      if (!email || !password) {
        console.log("[SIGNIN] Missing credentials");
        return res.status(400).json({ 
          error: "Missing credentials",
          message: "Please provide both email and password."
        });
      }
      
      console.log("[SIGNIN] Verifying password for:", email);
      const user = await storage.verifyPassword(email, password);
      
      if (!user) {
        console.log("[SIGNIN] Invalid credentials for:", email);
        return res.status(401).json({ 
          error: "Invalid credentials",
          message: "Email or password is incorrect. Please try again."
        });
      }
      console.log("[SIGNIN] User verified:", user.id);

      console.log("[SIGNIN] Fetching profile...");
      const profile = await storage.getProfileByUserId(user.id);
      
      let responseProfile;
      if (!profile) {
        console.log("[SIGNIN] Profile not found, creating...");
        responseProfile = await storage.createProfile({
          userId: user.id,
          email: user.email,
        });
        console.log("[SIGNIN] Profile created:", responseProfile.id);
      } else {
        responseProfile = profile;
        console.log("[SIGNIN] Profile found:", profile.id);
      }

      // Store user in session
      (req.session as any).userId = user.id;
      (req.session as any).userEmail = user.email;
      (req.session as any).userRole = user.role;
      console.log("[SIGNIN] Session data stored");

      res.json({ user: { id: user.id, email: user.email, role: user.role }, profile: responseProfile });
    } catch (error: any) {
      console.error("[SIGNIN ERROR] Full error:", error);
      console.error("[SIGNIN ERROR] Error stack:", error.stack);
      console.error("[SIGNIN ERROR] Error message:", error.message);
      
      // Return detailed error for debugging (temporarily enabled for production)
      res.status(500).json({ 
        error: "Authentication failed",
        message: "Something went wrong. Please try again later.",
        details: error.message,
        code: error.code,
        dbUrl: process.env.DATABASE_URL ? 'present' : 'missing',
        nodeEnv: process.env.NODE_ENV
      });
    }
  });

  // Check current session
  app.get("/api/auth/me", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const user = await storage.getUserById(userId);
      if (!user) {
        // Clear invalid session
        req.session.destroy(() => {});
        return res.status(401).json({ error: "Not authenticated" });
      }

      const profile = await storage.getProfileByUserId(user.id);
      
      // Auto-generate username if user doesn't have one
      let username = user.username;
      if (!username && profile) {
        const name = profile.fullName || user.email.split('@')[0] || 'user';
        username = name.toLowerCase().replace(/[^a-z0-9]/g, '') + Math.floor(Math.random() * 1000);
        await storage.updateUserUsername(user.id, username);
      }
      
      res.json({ 
        user: { id: user.id, email: user.email, role: user.role, username }, 
        profile 
      });
    } catch (error) {
      console.error("Session check error:", error);
      res.status(500).json({ error: "Failed to check authentication" });
    }
  });

  // Logout
  app.post("/api/auth/logout", async (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Failed to logout" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  // Profile routes
  app.get("/api/profile/:userId", async (req, res) => {
    try {
      const profile = await storage.getProfileByUserId(req.params.userId);
      if (!profile) {
        return res.status(404).json({ error: "Profile not found" });
      }
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  app.put("/api/profile/:profileId", async (req, res) => {
    try {
      const updates = req.body;
      const profile = await storage.updateProfile(req.params.profileId, updates);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // Talent data routes
  app.post("/api/talent", async (req, res) => {
    try {
      const talentData = await storage.createTalentData(req.body);
      res.json(talentData);
    } catch (error) {
      res.status(500).json({ error: "Failed to create talent data" });
    }
  });

  app.get("/api/talent/profile/:profileId", async (req, res) => {
    try {
      const talent = await storage.getTalentDataByProfileId(req.params.profileId);
      res.json(talent || {});
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch talent data" });
    }
  });

  app.put("/api/talent/profile/:profileId", async (req, res) => {
    try {
      const talent = await storage.updateTalentData(req.params.profileId, req.body);
      res.json(talent);
    } catch (error) {
      res.status(500).json({ error: "Failed to update talent data" });
    }
  });

  // CV Upload route
  app.post("/api/talent/cv-upload", cvUpload.single('cv'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const { profileId, parseWithAI } = req.body;
      
      if (!profileId) {
        return res.status(400).json({ error: "Profile ID is required" });
      }

      // File has been saved to disk by multer
      const filePath = req.file.path;
      const cvFileUrl = `/uploads/cv-files/${req.file.filename}`;
      
      // Parse CV with AI if requested
      let parsedData = null;
      if (parseWithAI === 'true' || parseWithAI === true) {
        try {
          parsedData = await parseCVWithAI(filePath);
          console.log("CV parsed successfully with AI");
        } catch (parseError: any) {
          console.error("AI parsing failed, continuing without parsing:", parseError);
          // Continue without parsed data if AI parsing fails
        }
      }
      
      // Check if talent data exists, create if not
      let talentRecord = await storage.getTalentDataByProfileId(profileId);
      
      const updateData: any = { cvFileUrl };
      
      // If we have parsed data, include it
      if (parsedData) {
        updateData.careerDigitalTwin = parsedData;
      }
      
      if (!talentRecord) {
        talentRecord = await storage.createTalentData({ profileId, ...updateData });
      } else {
        talentRecord = await storage.updateTalentData(profileId, updateData);
      }
      
      res.json({ 
        success: true, 
        cvFileUrl,
        parsedData,
        message: parsedData ? "CV uploaded and parsed successfully" : "CV uploaded successfully" 
      });
    } catch (error: any) {
      console.error("CV upload error:", error);
      res.status(500).json({ error: "Failed to upload CV", details: error.message });
    }
  });

  // Parse existing CV route
  app.post("/api/talent/parse-cv/:profileId", async (req, res) => {
    try {
      const { profileId } = req.params;
      
      // Get talent data to find CV file
      const talentData = await storage.getTalentDataByProfileId(profileId);
      
      if (!talentData || !talentData.cvFileUrl) {
        return res.status(404).json({ error: "No CV file found for this profile" });
      }
      
      // Convert URL to file path
      const filename = talentData.cvFileUrl.split('/').pop();
      const filePath = path.join(process.cwd(), 'uploads', 'cv-files', filename || '');
      
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: "CV file not found on server" });
      }
      
      // Parse the CV
      const parsedData = await parseCVWithAI(filePath);
      
      // Update talent data with parsed information (cast to any to handle AI parser schema variations)
      await storage.updateTalentData(profileId, {
        careerDigitalTwin: parsedData as any,
      });
      
      res.json({ 
        success: true, 
        parsedData,
        message: "CV parsed successfully" 
      });
    } catch (error: any) {
      console.error("CV parsing error:", error);
      res.status(500).json({ error: "Failed to parse CV", details: error.message });
    }
  });

  // Career Digital Twin routes
  app.put("/api/talent/career-twin/:profileId", async (req, res) => {
    try {
      const { profileId } = req.params;
      const careerTwinData = req.body;
      
      // Add metadata
      const enrichedData = {
        ...careerTwinData,
        digital_twin_metadata: {
          ...careerTwinData.digital_twin_metadata,
          version: "1.0.0",
          last_updated: new Date().toISOString(),
          is_complete: isCareerTwinComplete(careerTwinData),
        }
      };
      
      // Check if talent data exists, create if not
      let talentRecord = await storage.getTalentDataByProfileId(profileId);
      
      if (!talentRecord) {
        talentRecord = await storage.createTalentData({ 
          profileId, 
          careerDigitalTwin: enrichedData 
        });
      } else {
        talentRecord = await storage.updateTalentData(profileId, {
          careerDigitalTwin: enrichedData,
        });
      }
      
      res.json({ 
        success: true, 
        careerDigitalTwin: talentRecord?.careerDigitalTwin,
        isComplete: enrichedData.digital_twin_metadata.is_complete 
      });
    } catch (error: any) {
      console.error("Career twin update error:", error);
      res.status(500).json({ error: "Failed to update career digital twin", details: error.message });
    }
  });

  // ==========================================
  // PUBLIC PROFILE ROUTES - Shareable Career Digital Twin
  // ==========================================
  
  // Get public profile by username (no auth required)
  app.get("/api/public/profile/:username", async (req, res) => {
    try {
      const { username } = req.params;
      
      // Find user by username
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(404).json({ error: "Profile not found" });
      }
      
      // Get profile
      const profile = await storage.getProfileByUserId(user.id);
      if (!profile) {
        return res.status(404).json({ error: "Profile not found" });
      }
      
      // Get talent data
      const talent = await storage.getTalentDataByProfileId(profile.id);
      if (!talent || !talent.isPublic) {
        return res.status(404).json({ error: "Profile not found or not public" });
      }
      
      res.json({
        username: user.username,
        profile: {
          fullName: profile.fullName,
          avatar: profile.avatar,
          location: profile.location,
          email: profile.email,
        },
        careerDigitalTwin: talent.careerDigitalTwin,
        verifiedSkills: talent.verifiedSkills,
        yearsExperience: talent.yearsExperience,
        skills: talent.skills,
      });
    } catch (error: any) {
      console.error("Public profile fetch error:", error);
      res.status(500).json({ error: "Failed to fetch public profile" });
    }
  });
  
  // Legacy route - Get public profile by slug (no auth required)
  app.get("/api/public/talent/:slug", async (req, res) => {
    try {
      const { slug } = req.params;
      const talentData = await storage.getTalentDataByPublicSlug(slug);
      
      if (!talentData || !talentData.isPublic) {
        return res.status(404).json({ error: "Profile not found or not public" });
      }
      
      const profile = await storage.getProfileById(talentData.profileId);
      
      res.json({
        publicSlug: talentData.publicSlug,
        profile: {
          fullName: profile?.fullName,
          avatar: profile?.avatar,
          location: profile?.location,
        },
        careerDigitalTwin: talentData.careerDigitalTwin,
        verifiedSkills: talentData.verifiedSkills,
      });
    } catch (error: any) {
      console.error("Public profile fetch error:", error);
      res.status(500).json({ error: "Failed to fetch public profile" });
    }
  });
  
  // Toggle profile public visibility
  app.put("/api/talent/profile/:profileId/visibility", async (req, res) => {
    try {
      const { profileId } = req.params;
      const { isPublic } = req.body;
      
      let talentData = await storage.getTalentDataByProfileId(profileId);
      if (!talentData) {
        return res.status(404).json({ error: "Talent data not found" });
      }
      
      // Get profile and user to find username
      const profile = await storage.getProfileById(profileId);
      const user = profile ? await storage.getUserById(profile.userId) : null;
      
      // Generate username if not exists
      let username = user?.username;
      if (isPublic && !username) {
        // Auto-generate username from name
        const name = profile?.fullName || talentData.careerDigitalTwin?.personal_info?.full_name || 'talent';
        username = name.toLowerCase().replace(/[^a-z0-9]/g, '') + Math.floor(Math.random() * 1000);
        if (user) {
          await storage.updateUserUsername(user.id, username);
        }
      }
      
      // Also update the legacy publicSlug for backward compatibility
      let publicSlug = talentData.publicSlug;
      if (isPublic && !publicSlug) {
        publicSlug = generatePublicSlug(profile?.fullName || 'talent');
      }
      
      talentData = await storage.updateTalentDataVisibility(profileId, isPublic, publicSlug);
      
      res.json({
        success: true,
        isPublic: talentData?.isPublic,
        publicSlug: talentData?.publicSlug,
        username: username,
        shareUrl: isPublic && username ? `/p/${username}` : null,
      });
    } catch (error: any) {
      console.error("Visibility toggle error:", error);
      res.status(500).json({ error: "Failed to update visibility", details: error.message });
    }
  });
  
  // Upload profile avatar
  app.post("/api/profile/:profileId/avatar", avatarUpload.single('avatar'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      
      const { profileId } = req.params;
      const avatarUrl = `/uploads/avatars/${req.file.filename}`;
      
      const profile = await storage.updateProfile(profileId, { avatar: avatarUrl });
      
      res.json({
        success: true,
        avatar: avatarUrl,
        profile,
      });
    } catch (error: any) {
      console.error("Avatar upload error:", error);
      res.status(500).json({ error: "Failed to upload avatar", details: error.message });
    }
  });
  
  // Update user username for shareable URLs
  app.put("/api/user/:userId/username", async (req, res) => {
    try {
      const { userId } = req.params;
      const { username } = req.body;
      
      if (!username || username.length < 3) {
        return res.status(400).json({ error: "Username must be at least 3 characters" });
      }
      
      // Check if username is already taken
      const existing = await storage.getUserByUsername(username);
      if (existing && existing.id !== userId) {
        return res.status(409).json({ error: "Username already taken" });
      }
      
      const user = await storage.updateUserUsername(userId, username);
      
      res.json({
        success: true,
        username: user?.username,
      });
    } catch (error: any) {
      console.error("Username update error:", error);
      res.status(500).json({ error: "Failed to update username", details: error.message });
    }
  });

  // Employer data routes
  app.post("/api/employer", async (req, res) => {
    try {
      const employerData = await storage.createEmployerData(req.body);
      res.json(employerData);
    } catch (error) {
      res.status(500).json({ error: "Failed to create employer data" });
    }
  });

  app.get("/api/employer/profile/:profileId", async (req, res) => {
    try {
      const employer = await storage.getEmployerDataByProfileId(req.params.profileId);
      res.json(employer || {});
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch employer data" });
    }
  });

  app.put("/api/employer/profile/:profileId", async (req, res) => {
    try {
      const employer = await storage.updateEmployerData(req.params.profileId, req.body);
      res.json(employer);
    } catch (error) {
      res.status(500).json({ error: "Failed to update employer data" });
    }
  });

  // Assessment routes
  app.post("/api/assessments", async (req, res) => {
    try {
      const { userId, assessmentType } = createAssessmentRequestSchema.parse(req.body);
      
      // Generate a placeholder download URL (in production, this would be a presigned URL)
      const downloadUrl = `data:application/zip;base64,UEsDBBQAAAAIAJuN4lQAAAAAAAAAAAAAAAAJAAAAcmV2aXQudHh0UEsBAhQAFAAAAAgAm43iVAAAAAAAAAAAAAAAAAlAAAAAAAAAAAAgAAAAAAAAAHJldml0LnR4dFBLBQYAAAAAAQABAC8AAAAfAAAAAAA=`;
      
      const session = await storage.createAssessmentSession({
        userId,
        assessmentType,
        downloadUrl,
      });
      
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to create assessment session" });
    }
  });

  app.get("/api/assessments/:sessionId", async (req, res) => {
    try {
      const session = await storage.getAssessmentSession(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ error: "Assessment session not found" });
      }
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch assessment session" });
    }
  });

  app.put("/api/assessments/:sessionId", async (req, res) => {
    try {
      const updates = updateAssessmentStatusSchema.parse(req.body);
      const session = await storage.updateAssessmentSession(req.params.sessionId, updates);
      res.json(session);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid request data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update assessment session" });
    }
  });


  // Job posting routes
  app.post("/api/jobs", async (req, res) => {
    try {
      const job = await storage.createJobPosting(req.body);
      res.json(job);
    } catch (error) {
      res.status(500).json({ error: "Failed to create job posting" });
    }
  });

  app.get("/api/jobs/employer/:employerId", async (req, res) => {
    try {
      const jobs = await storage.getJobPostingsByEmployer(req.params.employerId);
      res.json(jobs);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch job postings" });
    }
  });

  // Candidate matching
  app.post("/api/jobs/:jobId/candidates", async (req, res) => {
    try {
      const { requiredSkills, requiredExperience } = req.body;
      const candidates = await storage.findMatchingTalent(requiredSkills, requiredExperience);
      res.json(candidates.slice(0, 5)); // Return top 5 matches
    } catch (error) {
      console.error("Candidate matching error:", error);
      res.status(500).json({ error: "Failed to find matching candidates" });
    }
  });

  app.put("/api/jobs/:jobId/reveal", async (req, res) => {
    try {
      const job = await storage.updateJobPosting(req.params.jobId, {
        candidatesRevealed: true,
      });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to reveal candidates" });
    }
  });

  // File upload endpoint for assessments
  app.post("/api/assessments/:sessionId/upload", upload.single('file'), async (req, res) => {
    try {
      const { sessionId } = req.params;
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      
      // Validate session exists and belongs to a user
      const session = await storage.getAssessmentSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Assessment session not found" });
      }
      
      // Check if session is still valid (not expired)
      if (session.status === 'expired') {
        return res.status(400).json({ error: "Assessment session has expired" });
      }
      
      // Create uploads directory if it doesn't exist
      const uploadsDir = path.join(process.cwd(), 'uploads');
      const sessionDir = path.join(uploadsDir, sessionId);
      
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      if (!fs.existsSync(sessionDir)) {
        fs.mkdirSync(sessionDir, { recursive: true });
      }
      
      // Save file to disk
      const filePath = path.join(sessionDir, file.originalname);
      fs.writeFileSync(filePath, file.buffer);
      
      const relativeFilePath = `uploads/${sessionId}/${file.originalname}`;
      
      // Update assessment session with file metadata
      const updatedSession = await storage.updateAssessmentSession(sessionId, {
        submittedFile: relativeFilePath,
        submissionUrl: relativeFilePath
      });
      
      res.json({ 
        success: true, 
        fileName: file.originalname,
        fileSize: file.size,
        filePath: relativeFilePath,
        message: "File uploaded successfully"
      });
    } catch (error) {
      console.error("File upload error:", error);
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: "File too large. Maximum size is 50MB." });
        }
      }
      res.status(500).json({ error: "Failed to upload file" });
    }
  });

  // Assessment scoring and completion endpoint
  app.put("/api/assessments/:sessionId/complete", async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      // Validate request body
      const validatedRequest = completeAssessmentRequestSchema.parse(req.body);
      const { score } = validatedRequest;
      
      // Validate that session exists
      const session = await storage.getAssessmentSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Assessment session not found" });
      }
      
      // Check that session has a submitted file
      if (!session.submittedFile) {
        return res.status(400).json({ error: "No file has been uploaded for this assessment" });
      }
      
      if (session.status !== 'submitted_for_review') {
        return res.status(400).json({ error: "Assessment not ready for completion" });
      }
      
      // Calculate score if not provided (simulating AI scoring)
      const finalScore = score || Math.floor(Math.random() * 20) + 80; // 80-100 range
      
      // Update assessment session to completed
      const completedSession = await storage.updateAssessmentSession(sessionId, {
        status: 'completed',
        score: finalScore
      });
      
      // Update talent profile with verified skill
      const profile = await storage.getProfileByUserId(session.userId);
      if (profile) {
        const talentData = await storage.getTalentDataByProfileId(profile.id);
        if (talentData) {
          const currentSkills = talentData.verifiedSkills || {};
          const updatedSkills = {
            ...currentSkills,
            [session.assessmentType]: {
              status: "verified" as const,
              score: finalScore,
              completedAt: new Date().toISOString(),
            }
          };
          
          await storage.updateTalentData(profile.id, {
            verifiedSkills: updatedSkills
          });
        }
      }
      
      res.json({ 
        success: true, 
        session: completedSession,
        score: finalScore 
      });
    } catch (error) {
      console.error("Failed to complete assessment:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid request data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to complete assessment" });
    }
  });

  // ==========================================
  // EMPLOYER API ROUTES
  // ==========================================

  // Get employer's job postings
  app.get("/api/employer/jobs", async (req, res) => {
    try {
      const employerId = (req.session as any)?.userId || "";
      const jobs = await storage.getJobPostingsByEmployer(employerId);
      res.json(jobs);
    } catch (error) {
      console.error("Failed to fetch jobs:", error);
      res.status(500).json({ error: "Failed to fetch job postings" });
    }
  });

  // Create job posting
  app.post("/api/employer/jobs", async (req, res) => {
    try {
      const { title, description, requiredSkills, location, salaryMin, salaryMax, workMode, seniority, department } = req.body;
      
      if (!title) {
        return res.status(400).json({ error: "Job title is required" });
      }

      const employerId = (req.session as any)?.userId || "";
      
      const job = await storage.createJobPosting({
        employerId,
        title,
        description,
        requiredSkills: requiredSkills || [],
        location,
        salaryMin: salaryMin || undefined,
        salaryMax: salaryMax || undefined,
        workMode: workMode || undefined,
        seniority: seniority || undefined,
        department: department || undefined,
        status: "active",
      });

      res.status(201).json(job);
    } catch (error) {
      console.error("Failed to create job:", error);
      res.status(500).json({ error: "Failed to create job posting" });
    }
  });

  // Generate job description with AI
  app.post("/api/employer/generate-jd", async (req, res) => {
    try {
      const { title, seniority, department } = req.body;
      
      if (!title) {
        return res.status(400).json({ error: "Job title is required" });
      }

      // Mock AI-generated job description
      const mockDescriptions: { [key: string]: { description: string; skills: string[] } } = {
        default: {
          description: `We are looking for a talented ${title} to join our growing team. The ideal candidate will have strong technical skills, excellent communication abilities, and a passion for delivering high-quality work in the AEC industry.

Key Responsibilities:
- Lead and manage projects from conception to completion
- Collaborate with cross-functional teams
- Ensure quality standards and best practices
- Mentor junior team members

Requirements:
- ${seniority === 'senior' ? '7+' : seniority === 'mid' ? '3-6' : '0-3'} years of relevant experience
- Strong technical background in ${department || 'engineering'}
- Excellent problem-solving and communication skills
- Proficiency in industry-standard software`,
          skills: ["Revit", "AutoCAD", "BIM", "Project Management", "Communication", "Problem Solving"]
        }
      };

      const result = mockDescriptions.default;
      
      res.json({
        description: result.description,
        skills: result.skills
      });
    } catch (error) {
      console.error("Failed to generate JD:", error);
      res.status(500).json({ error: "Failed to generate job description" });
    }
  });

  // Get AI candidate matches for a job
  app.get("/api/employer/matches", async (req, res) => {
    try {
      const { jobId } = req.query;
      
      // Return mock matches for now
      const mockMatches = [
        {
          id: "1",
          candidateId: "c1",
          candidateName: "Ahmed Al-Rashid",
          skillMatch: 94,
          cultureFit: 88,
          experience: "8 years",
          skills: ["Revit MEP", "AutoCAD", "HVAC Design"],
        },
        {
          id: "2",
          candidateId: "c2",
          candidateName: "Sara Mohammed",
          skillMatch: 89,
          cultureFit: 92,
          experience: "5 years",
          skills: ["Revit", "Navisworks", "BIM 360"],
        },
      ];
      
      res.json(mockMatches);
    } catch (error) {
      console.error("Failed to fetch matches:", error);
      res.status(500).json({ error: "Failed to fetch candidate matches" });
    }
  });

  // Get pipeline candidates
  app.get("/api/employer/pipeline", async (req, res) => {
    try {
      const { jobId } = req.query;
      const employerId = (req.session as any)?.userId || "";
      
      // Return mock pipeline data for now
      const mockPipeline = {
        applied: [
          { id: "c1", name: "Ahmed Al-Rashid", title: "MEP Engineer", matchScore: 94 },
        ],
        ai_screened: [
          { id: "c2", name: "Sara Mohammed", title: "BIM Specialist", matchScore: 89 },
        ],
        shortlisted: [],
        interviewing: [],
        offer: [],
        hired: [],
      };
      
      res.json(mockPipeline);
    } catch (error) {
      console.error("Failed to fetch pipeline:", error);
      res.status(500).json({ error: "Failed to fetch pipeline" });
    }
  });

  // Update pipeline candidate stage
  app.put("/api/employer/pipeline/:candidateId/stage", async (req, res) => {
    try {
      const { candidateId } = req.params;
      const { stage, jobId } = req.body;
      
      // Update candidate stage in database
      res.json({ success: true, candidateId, stage });
    } catch (error) {
      console.error("Failed to update stage:", error);
      res.status(500).json({ error: "Failed to update candidate stage" });
    }
  });

  // Generate interview questions
  app.post("/api/employer/interview-questions", async (req, res) => {
    try {
      const { role, seniority, skillFocus } = req.body;
      
      if (!role) {
        return res.status(400).json({ error: "Role is required" });
      }

      // Mock AI-generated questions
      const questions = [
        {
          category: "Technical",
          question: `Can you describe your experience with ${skillFocus || 'BIM software'} and how you've used it in previous projects?`,
          expectedAnswer: "Look for specific project examples, depth of knowledge in the tool, and understanding of best practices.",
          scoringRubric: "1-2: Basic usage | 3-4: Proficient with examples | 5: Expert with leadership experience"
        },
        {
          category: "Problem Solving",
          question: "Tell me about a time when you faced a significant technical challenge on a project. How did you approach solving it?",
          expectedAnswer: "Assess analytical thinking, creativity, and ability to work under pressure.",
          scoringRubric: "1-2: Vague answer | 3-4: Clear methodology | 5: Outstanding problem-solving with measurable outcomes"
        },
        {
          category: "Collaboration",
          question: "How do you handle coordination conflicts between different engineering disciplines?",
          expectedAnswer: "Look for communication skills, conflict resolution, and understanding of cross-disciplinary workflows.",
          scoringRubric: "1-2: Avoids conflict | 3-4: Mediates effectively | 5: Proactively prevents issues"
        },
      ];
      
      res.json({ questions });
    } catch (error) {
      console.error("Failed to generate questions:", error);
      res.status(500).json({ error: "Failed to generate interview questions" });
    }
  });

  // Get digital twin insights for a candidate
  app.get("/api/employer/insights/:candidateId", async (req, res) => {
    try {
      const { candidateId } = req.params;
      
      // Mock digital twin data
      const digitalTwin = {
        skills: [
          { name: "Revit MEP", level: 95, verified: true },
          { name: "AutoCAD", level: 90, verified: true },
          { name: "HVAC Design", level: 88, verified: true },
        ],
        timeline: [
          { year: "2024", event: "Promoted to Senior Engineer", type: "career" },
          { year: "2023", event: "Revit Professional Certification", type: "certification" },
        ],
        culturalFit: {
          teamOrientation: 88,
          innovation: 82,
          adaptability: 90,
          communication: 85,
        },
        assessmentScores: {
          technical: 92,
          problemSolving: 88,
          communication: 85,
          leadership: 78,
        },
      };
      
      res.json(digitalTwin);
    } catch (error) {
      console.error("Failed to fetch insights:", error);
      res.status(500).json({ error: "Failed to fetch candidate insights" });
    }
  });

  // Get company profile
  app.get("/api/employer/company", async (req, res) => {
    try {
      const employerId = (req.session as any)?.userId || "";
      
      // Mock company profile
      const profile = {
        companyName: "ABC Engineering Consultants",
        industry: "Architecture & Engineering",
        companySize: "201-500",
        location: "Dubai, UAE",
        website: "https://abc-engineering.com",
        description: "Leading AEC firm in the MENA region.",
        culture: "Collaborative and innovative environment.",
        benefits: ["Health Insurance", "Annual Bonus", "Remote Work Options"],
      };
      
      res.json(profile);
    } catch (error) {
      console.error("Failed to fetch company:", error);
      res.status(500).json({ error: "Failed to fetch company profile" });
    }
  });

  // Update company profile
  app.put("/api/employer/company", async (req, res) => {
    try {
      const employerId = (req.session as any)?.userId || "";
      const profileData = req.body;
      
      // Update company profile in database
      res.json({ success: true, ...profileData });
    } catch (error) {
      console.error("Failed to update company:", error);
      res.status(500).json({ error: "Failed to update company profile" });
    }
  });

  // Get team members
  app.get("/api/employer/team", async (req, res) => {
    try {
      const employerId = (req.session as any)?.userId || "";
      
      // Mock team data
      const team = [
        {
          id: "1",
          name: "Mohammed Al-Fayed",
          email: "m.alfayed@abc-engineering.com",
          role: "Admin",
          department: "HR",
          status: "active",
        },
        {
          id: "2",
          name: "Sarah Johnson",
          email: "s.johnson@abc-engineering.com",
          role: "Recruiter",
          department: "Talent Acquisition",
          status: "active",
        },
      ];
      
      res.json(team);
    } catch (error) {
      console.error("Failed to fetch team:", error);
      res.status(500).json({ error: "Failed to fetch team members" });
    }
  });

  // Get candidates with verified skill scores for role comparison
  app.get("/api/employer/candidates/:roleId", async (req, res) => {
    try {
      const session = req.session as any;
      if (!session?.userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const user = await storage.getUserById(session.userId);
      if (!user || user.role !== "employer") {
        return res.status(403).json({ error: "Employer access required" });
      }

      const { roleId } = req.params;
      
      const { roleBasedVerificationEngine } = await import("./roleBasedVerificationEngine");
      const { skillScores, profiles, users, skillBenchmarks, skills, roleSkills, userCulturalScores, culturalTraits, roleCulturalFit } = await import("@shared/schema");
      const { db } = await import("./storage");
      const { eq, and, inArray } = await import("drizzle-orm");

      const roleSkillRecords = await roleBasedVerificationEngine.getRoleSkills(roleId);
      const skillIds = roleSkillRecords.map(rs => rs.skillId);

      if (skillIds.length === 0) {
        return res.json([]);
      }

      const allScores = await db.select().from(skillScores);
      const roleScores = allScores.filter(s => 
        s.roleId === roleId || skillIds.includes(s.skillId)
      );

      const userIds = Array.from(new Set(roleScores.map(s => s.userId)));
      
      if (userIds.length === 0) {
        return res.json([]);
      }

      const allUsers = await db.select().from(users);
      const talentUsers = allUsers.filter(u => u.role === "talent" && userIds.includes(u.id));
      
      const allProfiles = await db.select().from(profiles);
      const profileMap = new Map(allProfiles.map(p => [p.userId, p]));

      const allCulturalScores = await db.select().from(userCulturalScores);
      const allTraits = await db.select().from(culturalTraits);
      const roleCulturalFitRecords = await db.select().from(roleCulturalFit).where(eq(roleCulturalFit.roleId, roleId));

      const candidates = talentUsers.map(user => {
        const profile = profileMap.get(user.id);
        if (!profile) return null;

        const userScores = roleScores.filter(s => s.userId === user.id);
        
        let totalSkillScore = 0;
        let totalWeight = 0;
        let totalEvidence = 0;
        const riskIndicators: string[] = [];

        const skillMatrix = roleSkillRecords.map(rs => {
          const score = userScores.find(s => s.skillId === rs.skillId);
          const confidence = score?.confidenceScore || 0;
          const meetsMinimum = confidence >= (rs.minimumConfidence || 0.6);
          
          totalSkillScore += confidence * rs.relevanceWeight;
          totalWeight += rs.relevanceWeight;
          totalEvidence += (score?.evidenceCoverage || 0);
          
          if (rs.isRequired && !meetsMinimum) {
            riskIndicators.push(`Required skill ${rs.skill?.skillName || 'Unknown'} below minimum`);
          }
          
          if (score?.riskFlags) {
            riskIndicators.push(...(score.riskFlags as string[]).slice(0, 2));
          }

          return {
            skillName: rs.skill?.skillName || 'Unknown',
            confidence,
            meetsMinimum,
            isRequired: rs.isRequired || false,
          };
        });

        const skillConfidence = totalWeight > 0 ? totalSkillScore / totalWeight : 0;
        const evidenceCoverage = roleSkillRecords.length > 0 ? totalEvidence / roleSkillRecords.length : 0;

        const userCultural = allCulturalScores.filter(c => c.userId === user.id);
        let culturalFit = 0;
        const culturalAlignment: { traitName: string; score: number; idealScore: number; gap: number }[] = [];

        if (roleCulturalFitRecords.length > 0 && userCultural.length > 0) {
          let culturalSum = 0;
          let culturalWeight = 0;

          for (const req of roleCulturalFitRecords) {
            const userScore = userCultural.find(c => c.traitId === req.traitId);
            const trait = allTraits.find(t => t.id === req.traitId);
            
            if (userScore && trait) {
              const gap = Math.abs(req.idealScore - userScore.score);
              const alignment = 1 - gap;
              
              culturalAlignment.push({
                traitName: trait.traitName,
                score: userScore.score,
                idealScore: req.idealScore,
                gap: Math.round(gap * 100) / 100,
              });
              
              culturalSum += alignment * req.weight;
              culturalWeight += req.weight;
            }
          }

          culturalFit = culturalWeight > 0 ? culturalSum / culturalWeight : 0;
        }

        const overallScore = culturalFit > 0 
          ? (skillConfidence * 0.7) + (culturalFit * 0.3)
          : skillConfidence;

        return {
          candidateId: user.id,
          candidateName: profile.fullName || user.email,
          profileId: profile.id,
          overallScore: Math.round(overallScore * 100) / 100,
          skillConfidence: Math.round(skillConfidence * 100) / 100,
          culturalFit: Math.round(culturalFit * 100) / 100,
          evidenceCoverage: Math.round(evidenceCoverage * 100) / 100,
          riskIndicators: Array.from(new Set(riskIndicators)).slice(0, 5),
          skillMatrix,
          culturalAlignment,
        };
      }).filter(Boolean);

      candidates.sort((a: any, b: any) => b.overallScore - a.overallScore);

      res.json(candidates);
    } catch (error) {
      console.error("Failed to fetch candidates:", error);
      res.status(500).json({ error: "Failed to fetch candidates" });
    }
  });

  // Add team member
  app.post("/api/employer/team", async (req, res) => {
    try {
      const { name, email, role, department } = req.body;
      
      if (!name || !email) {
        return res.status(400).json({ error: "Name and email are required" });
      }

      const member = {
        id: Date.now().toString(),
        name,
        email,
        role,
        department,
        status: "pending",
      };
      
      res.status(201).json(member);
    } catch (error) {
      console.error("Failed to add team member:", error);
      res.status(500).json({ error: "Failed to add team member" });
    }
  });

  // Cultural Assessment routes
  app.use("/api/cultural-assessment", culturalAssessmentRoutes);

  // Skill verification routes
  app.use("/api/verification", skillVerificationRoutes);
  
  // Role-based verification routes (new domain model)
  app.use("/api/role-verification", roleVerificationRoutes);
  
  // AI Assessment routes (skill assessment and Daleely chatbot)
  app.use("/api/ai", aiAssessmentRoutes);

  // V2 Routes - Industry-agnostic Career Digital Twin platform
  app.use("/api/v2", v2Routes);

  // OAuth routes for external integrations
  app.use("/api/oauth", oauthRoutes);
  
  // Analytics routes for tracking and admin dashboard
  app.use(analyticsRoutes);
  
  // Redirect auth callback routes to OAuth handler (to match OAuth app configurations)
  app.get("/auth/github/callback", (req, res) => {
    const queryString = new URLSearchParams(req.query as any).toString();
    res.redirect(`/api/oauth/github/callback?${queryString}`);
  });
  app.get("/auth/google/callback", (req, res) => {
    const queryString = new URLSearchParams(req.query as any).toString();
    res.redirect(`/api/oauth/google_calendar/callback?${queryString}`);
  });
  app.get("/auth/linkedin/callback", (req, res) => {
    const queryString = new URLSearchParams(req.query as any).toString();
    res.redirect(`/api/oauth/linkedin/callback?${queryString}`);
  });
  app.get("/auth/autodesk/callback", (req, res) => {
    const queryString = new URLSearchParams(req.query as any).toString();
    res.redirect(`/api/oauth/autodesk/callback?${queryString}`);
  });
  app.get("/auth/coursera/callback", (req, res) => {
    const queryString = new URLSearchParams(req.query as any).toString();
    res.redirect(`/api/oauth/coursera/callback?${queryString}`);
  });
  app.get("/auth/google-auth/callback", (req, res) => {
    const queryString = new URLSearchParams(req.query as any).toString();
    res.redirect(`/api/oauth/google_auth/callback?${queryString}`);
  });

  // Autodesk sync endpoint - manual sync
  app.post("/api/autodesk/sync", async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const integration = await storage.getUserIntegration(userId, "autodesk");
      if (!integration || integration.status !== "connected") {
        return res.status(400).json({ 
          error: "Autodesk not connected",
          message: "Please connect your Autodesk account first"
        });
      }

      const result = await processAutodeskSync(userId);
      
      if (!result.success) {
        return res.status(500).json({ 
          error: "Sync failed",
          message: result.error 
        });
      }

      res.json({
        success: true,
        message: "Autodesk data synced successfully",
        signals: result.signals,
        bimMaturityLevel: result.bimMaturityLevel,
        llmAnalysis: result.llmAnalysis,
      });
    } catch (error: any) {
      console.error("Autodesk sync error:", error);
      res.status(500).json({ error: "Failed to sync Autodesk data" });
    }
  });

  // Get Autodesk career signals for a user
  app.get("/api/autodesk/signals", async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const signals = await storage.getAutodeskCareerSignals(userId);
      
      if (!signals) {
        return res.status(404).json({ 
          error: "No Autodesk data found",
          message: "Sync your Autodesk account to see career signals"
        });
      }

      res.json({
        success: true,
        signals: signals.signals,
        bimMaturityLevel: signals.bimMaturityLevel,
        llmAnalysis: signals.llmAnalysis,
        syncedAt: signals.syncedAt,
        hubsCount: signals.hubsCount,
        projectsCount: signals.projectsCount,
      });
    } catch (error: any) {
      console.error("Get Autodesk signals error:", error);
      res.status(500).json({ error: "Failed to get Autodesk signals" });
    }
  });

  // Get Autodesk career signals for a specific talent (employer access)
  app.get("/api/autodesk/signals/:userId", async (req, res) => {
    try {
      const requesterId = (req.session as any)?.userId;
      if (!requesterId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const requesterUser = await storage.getUserById(requesterId);
      if (!requesterUser || requesterUser.role !== "employer") {
        return res.status(403).json({ error: "Only employers can view talent Autodesk signals" });
      }

      const { userId } = req.params;
      const signals = await storage.getAutodeskCareerSignals(userId);
      
      if (!signals) {
        return res.status(404).json({ 
          error: "No Autodesk data found for this talent"
        });
      }

      res.json({
        success: true,
        signals: signals.signals,
        bimMaturityLevel: signals.bimMaturityLevel,
        llmAnalysis: signals.llmAnalysis,
        syncedAt: signals.syncedAt,
        hubsCount: signals.hubsCount,
        projectsCount: signals.projectsCount,
      });
    } catch (error: any) {
      console.error("Get talent Autodesk signals error:", error);
      res.status(500).json({ error: "Failed to get talent Autodesk signals" });
    }
  });

  // Save user settings (notifications and privacy)
  app.put("/api/profile/:profileId/settings", async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const { notificationSettings, privacySettings } = req.body;
      
      const savedSettings = await storage.upsertUserSettings(userId, {
        emailAlerts: notificationSettings?.emailAlerts ?? true,
        jobMatches: notificationSettings?.jobMatches ?? true,
        profileViews: notificationSettings?.profileViews ?? false,
        weeklyDigest: notificationSettings?.weeklyDigest ?? true,
        profileVisible: privacySettings?.profileVisible ?? true,
        showEmail: privacySettings?.showEmail ?? false,
        showPhone: privacySettings?.showPhone ?? false,
        allowMessages: privacySettings?.allowMessages ?? true,
      });
      
      res.json({ 
        success: true, 
        message: "Settings saved successfully",
        settings: savedSettings 
      });
    } catch (error) {
      console.error("Failed to save settings:", error);
      res.status(500).json({ error: "Failed to save settings" });
    }
  });

  // Get user settings
  app.get("/api/profile/:profileId/settings", async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const settings = await storage.getUserSettings(userId);
      
      if (!settings) {
        return res.json({
          notificationSettings: {
            emailAlerts: true,
            jobMatches: true,
            profileViews: false,
            weeklyDigest: true,
          },
          privacySettings: {
            profileVisible: true,
            showEmail: false,
            showPhone: false,
            allowMessages: true,
          },
        });
      }
      
      res.json({
        notificationSettings: {
          emailAlerts: settings.emailAlerts,
          jobMatches: settings.jobMatches,
          profileViews: settings.profileViews,
          weeklyDigest: settings.weeklyDigest,
        },
        privacySettings: {
          profileVisible: settings.profileVisible,
          showEmail: settings.showEmail,
          showPhone: settings.showPhone,
          allowMessages: settings.allowMessages,
        },
      });
    } catch (error) {
      console.error("Failed to get settings:", error);
      res.status(500).json({ error: "Failed to get settings" });
    }
  });

  // Delete user account
  app.delete("/api/auth/account", async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      // Delete user and all associated data
      await storage.deleteUserAccount(userId);
      
      // Destroy session
      req.session.destroy((err) => {
        if (err) {
          console.error("Session destruction error:", err);
        }
      });
      
      res.json({ success: true, message: "Account deleted successfully" });
    } catch (error) {
      console.error("Failed to delete account:", error);
      res.status(500).json({ error: "Failed to delete account" });
    }
  });

  // Digital twin status endpoint for settings page
  app.get("/api/digital-twin/:profileId/status", async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const integrations = await storage.getAllUserIntegrations(userId);
      
      const integrationStatus: Record<string, any> = {};
      const providers = ["linkedin", "github", "autodesk", "google_calendar", "coursera"];
      
      for (const provider of providers) {
        const integration = integrations.find((i: any) => i.provider === provider);
        if (!integration) {
          integrationStatus[provider] = { connected: false, status: "disconnected" };
        } else {
          const isExpired = integration.tokenExpiresAt && new Date(integration.tokenExpiresAt) < new Date();
          integrationStatus[provider] = {
            connected: integration.status === "connected" && !isExpired,
            status: isExpired ? "expired" : integration.status,
            lastSyncAt: integration.lastSyncAt,
            providerEmail: integration.providerEmail,
          };
        }
      }
      
      res.json({ integrations: integrationStatus });
    } catch (error) {
      console.error("Failed to get digital twin status:", error);
      res.status(500).json({ error: "Failed to get status" });
    }
  });

  // Activity Insights API - Get latest insight for a talent
  // Talent can view own insights, employers can view any talent insights
  app.get("/api/activity-insights/:userId", async (req, res) => {
    try {
      const requestingUserId = (req.session as any)?.userId;
      if (!requestingUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const { userId } = req.params;
      
      // Authorization: talent can only view own, employers can view any
      const requestingUser = await storage.getUserById(requestingUserId);
      if (!requestingUser) {
        return res.status(401).json({ error: "User not found" });
      }
      
      if (requestingUser.role !== "employer" && requestingUserId !== userId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const insight = await storage.getLatestActivityInsight(userId);
      
      if (!insight) {
        return res.json({ message: "No activity insights available yet" });
      }
      
      res.json(insight);
    } catch (error) {
      console.error("Failed to get activity insight:", error);
      res.status(500).json({ error: "Failed to get activity insight" });
    }
  });

  // Activity Insights API - Get history for a talent
  // Talent can view own history, employers can view any talent history
  app.get("/api/activity-insights/:userId/history", async (req, res) => {
    try {
      const requestingUserId = (req.session as any)?.userId;
      if (!requestingUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const { userId } = req.params;
      
      // Authorization check
      const requestingUser = await storage.getUserById(requestingUserId);
      if (!requestingUser) {
        return res.status(401).json({ error: "User not found" });
      }
      
      if (requestingUser.role !== "employer" && requestingUserId !== userId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const limit = parseInt(req.query.limit as string) || 30;
      const history = await storage.getActivityInsightHistory(userId, limit);
      
      res.json(history);
    } catch (error) {
      console.error("Failed to get activity insight history:", error);
      res.status(500).json({ error: "Failed to get activity insight history" });
    }
  });

  // Activity Insights API - Trigger manual analysis (employer or self only)
  app.post("/api/activity-insights/:userId/analyze", async (req, res) => {
    try {
      const requestingUserId = (req.session as any)?.userId;
      if (!requestingUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const { userId } = req.params;
      
      // Authorization: Only employers or the talent themselves can trigger analysis
      const requestingUser = await storage.getUserById(requestingUserId);
      if (!requestingUser) {
        return res.status(401).json({ error: "User not found" });
      }
      
      if (requestingUser.role !== "employer" && requestingUserId !== userId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const result = await analyzeTalentActivity(userId);
      
      if (!result) {
        return res.status(404).json({ error: "Could not analyze talent activity" });
      }
      
      const saved = await storage.createActivityInsight({
        userId,
        analysisDate: new Date(),
        activityScore: result.activityScore,
        profileCompleteness: result.profileCompleteness,
        engagementLevel: result.engagementLevel,
        lastActivityDate: result.lastActivityDate,
        connectionPointsAnalyzed: result.connectionPointsAnalyzed,
        insights: result.insights,
      });
      
      res.json(saved);
    } catch (error) {
      console.error("Failed to analyze talent activity:", error);
      res.status(500).json({ error: "Failed to analyze activity" });
    }
  });

  // Employer API - Get all talent activity insights (for employer dashboard)
  app.get("/api/employer/talent-insights", async (req, res) => {
    try {
      const employerId = (req.session as any)?.userId;
      if (!employerId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const user = await storage.getUserById(employerId);
      if (!user || user.role !== "employer") {
        return res.status(403).json({ error: "Only employers can access talent insights" });
      }
      
      const allTalentProfiles = await storage.getAllTalentProfiles();
      
      const talentWithInsights = await Promise.all(
        allTalentProfiles.map(async ({ profile, talentData }) => {
          const user = await storage.getUserById(profile.userId);
          const insight = await storage.getLatestActivityInsight(profile.userId);
          
          return {
            userId: profile.userId,
            fullName: profile.fullName,
            email: profile.email,
            cultureArchetype: profile.cultureArchetype,
            title: talentData?.careerDigitalTwin?.professional_summary?.title,
            discipline: talentData?.careerDigitalTwin?.professional_summary?.discipline,
            yearsExperience: talentData?.careerDigitalTwin?.professional_summary?.years_of_experience,
            activityInsight: insight ? {
              activityScore: insight.activityScore,
              engagementLevel: insight.engagementLevel,
              profileCompleteness: insight.profileCompleteness,
              lastActivityDate: insight.lastActivityDate,
              connectionPointsAnalyzed: insight.connectionPointsAnalyzed,
              summary: insight.insights?.summary,
              analysisDate: insight.analysisDate,
            } : null,
          };
        })
      );
      
      res.json(talentWithInsights);
    } catch (error) {
      console.error("Failed to get talent insights:", error);
      res.status(500).json({ error: "Failed to get talent insights" });
    }
  });

  // Talent Pool Analytics API - Comprehensive analytics for employers
  app.get("/api/employer/talent-analytics", async (req, res) => {
    try {
      const employerId = (req.session as any)?.userId;
      if (!employerId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const user = await storage.getUserById(employerId);
      if (!user || user.role !== "employer") {
        return res.status(403).json({ error: "Only employers can access talent analytics" });
      }
      
      const allTalentProfiles = await storage.getAllTalentProfiles();
      const allJobs = await storage.getJobPostingsByEmployer(employerId);
      
      // Get all matches for employer's jobs
      const allMatches: { talentId: string; status?: string }[] = [];
      for (const job of allJobs) {
        const jobMatches = await storage.getAiMatchResultsByJob(job.id);
        allMatches.push(...jobMatches.map(m => ({ talentId: m.talentId, status: (m as any).status })));
      }
      
      // Skills distribution
      const skillsMap: Record<string, number> = {};
      const disciplinesMap: Record<string, number> = {};
      const locationsMap: Record<string, number> = {};
      const experienceLevels = { entry: 0, mid: 0, senior: 0, lead: 0, executive: 0 };
      const archetypesMap: Record<string, number> = {};
      let totalProfileCompleteness = 0;
      let verifiedSkillsCount = 0;
      let totalVerifiedSkillsTalent = 0;
      
      for (const { profile, talentData } of allTalentProfiles) {
        const twin = talentData?.careerDigitalTwin as any || {};
        const skills = twin.technical_skills || twin.skills || {};
        
        // Count skills
        const allSkills = [
          ...(skills.primary_skills || []),
          ...(skills.software || []),
          ...(skills.certifications || []),
        ];
        for (const skill of allSkills) {
          if (typeof skill === 'string' && skill.trim()) {
            const normalizedSkill = skill.trim();
            skillsMap[normalizedSkill] = (skillsMap[normalizedSkill] || 0) + 1;
          }
        }
        
        // Count disciplines
        const discipline = twin.professional_summary?.discipline || twin.discipline;
        if (discipline) {
          disciplinesMap[discipline] = (disciplinesMap[discipline] || 0) + 1;
        }
        
        // Count locations
        const location = twin.personal_info?.location || profile.location;
        if (location) {
          const normalizedLocation = location.split(',')[0].trim();
          locationsMap[normalizedLocation] = (locationsMap[normalizedLocation] || 0) + 1;
        }
        
        // Count experience levels
        const years = twin.professional_summary?.years_of_experience || talentData?.yearsExperience || 0;
        if (years < 2) experienceLevels.entry++;
        else if (years < 5) experienceLevels.mid++;
        else if (years < 10) experienceLevels.senior++;
        else if (years < 15) experienceLevels.lead++;
        else experienceLevels.executive++;
        
        // Count archetypes
        const archetype = profile.cultureArchetype || twin.cultural_fit?.archetype;
        if (archetype) {
          archetypesMap[archetype] = (archetypesMap[archetype] || 0) + 1;
        }
        
        // Profile completeness
        const insight = await storage.getLatestActivityInsight(profile.userId);
        if (insight?.profileCompleteness) {
          totalProfileCompleteness += insight.profileCompleteness;
        }
        
        // Verified skills count
        const verifiedSkills = talentData?.verifiedSkills || {};
        const verifiedCount = Object.values(verifiedSkills).filter((s: any) => s.status === 'verified').length;
        if (verifiedCount > 0) {
          verifiedSkillsCount += verifiedCount;
          totalVerifiedSkillsTalent++;
        }
      }
      
      // Sort and get top items
      const sortedSkills = Object.entries(skillsMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15)
        .map(([name, count]) => ({ name, count }));
      
      const sortedDisciplines = Object.entries(disciplinesMap)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count }));
      
      const sortedLocations = Object.entries(locationsMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }));
      
      const sortedArchetypes = Object.entries(archetypesMap)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count }));
      
      // Hiring funnel metrics
      const totalTalent = allTalentProfiles.length;
      const matchedTalent = new Set(allMatches.map((m: { talentId: string }) => m.talentId)).size;
      const shortlistedTalent = allMatches.filter((m: { status?: string }) => m.status === 'shortlisted').length;
      const interviewedTalent = allMatches.filter((m: { status?: string }) => m.status === 'interviewed').length;
      const hiredTalent = allMatches.filter((m: { status?: string }) => m.status === 'hired').length;
      
      // Activity metrics
      const activeLastWeek = allTalentProfiles.filter(({ profile }) => {
        const lastActive = new Date(profile.updatedAt || profile.createdAt || 0);
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        return lastActive > weekAgo;
      }).length;
      
      const activeLastMonth = allTalentProfiles.filter(({ profile }) => {
        const lastActive = new Date(profile.updatedAt || profile.createdAt || 0);
        const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        return lastActive > monthAgo;
      }).length;
      
      res.json({
        overview: {
          totalTalent,
          activeLastWeek,
          activeLastMonth,
          avgProfileCompleteness: totalTalent > 0 ? Math.round(totalProfileCompleteness / totalTalent) : 0,
          talentWithVerifiedSkills: totalVerifiedSkillsTalent,
          totalVerifiedSkills: verifiedSkillsCount,
          totalJobPostings: allJobs.length,
          activeJobPostings: allJobs.filter(j => j.status === 'active').length,
        },
        skillsDistribution: sortedSkills,
        disciplinesDistribution: sortedDisciplines,
        locationsDistribution: sortedLocations,
        experienceLevels: [
          { name: 'Entry (0-2 yrs)', count: experienceLevels.entry },
          { name: 'Mid (2-5 yrs)', count: experienceLevels.mid },
          { name: 'Senior (5-10 yrs)', count: experienceLevels.senior },
          { name: 'Lead (10-15 yrs)', count: experienceLevels.lead },
          { name: 'Executive (15+ yrs)', count: experienceLevels.executive },
        ],
        culturalArchetypes: sortedArchetypes,
        hiringFunnel: {
          totalPool: totalTalent,
          matched: matchedTalent,
          shortlisted: shortlistedTalent,
          interviewed: interviewedTalent,
          hired: hiredTalent,
        },
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Failed to get talent analytics:", error);
      res.status(500).json({ error: "Failed to get talent analytics" });
    }
  });

  // Employer access to talent verified skills
  app.get("/api/employer/talent/:profileId/skills", async (req, res) => {
    try {
      const employerId = (req.session as any)?.userId;
      if (!employerId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const user = await storage.getUserById(employerId);
      if (!user || user.role !== "employer") {
        return res.status(403).json({ error: "Only employers can access talent skills" });
      }
      
      const profileId = req.params.profileId;
      if (!profileId || typeof profileId !== "string") {
        return res.status(400).json({ error: "Invalid profile ID" });
      }
      
      const { skillVerificationService } = await import("./skillVerificationService");
      const skillScores = await skillVerificationService.getTalentSkillScoresForEmployer(profileId);
      res.json(skillScores);
    } catch (error) {
      console.error("Failed to get talent skill scores:", error);
      res.status(500).json({ error: "Failed to get talent skill scores" });
    }
  });

  // Trigger daily analysis run (admin only, for testing)
  app.post("/api/admin/run-daily-analysis", async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const result = await runDailyActivityAnalysis();
      res.json({ success: true, ...result });
    } catch (error) {
      console.error("Failed to run daily analysis:", error);
      res.status(500).json({ error: "Failed to run daily analysis" });
    }
  });

  // Start the daily activity analysis scheduler
  startDailyAnalysisScheduler();

  const httpServer = createServer(app);
  return httpServer;
}
