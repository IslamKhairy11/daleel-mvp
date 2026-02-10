import type { Express } from "express";
import { storage } from "./storage";
import multer from "multer";
import path from "path";
import fs from "fs";
import { parseCVForIntake } from "./intakeCvParser";
import { computeLayer1Scores } from "./layer1Scoring";
import { generateLayer2Scenarios, evaluateLayer2Response } from "./layer2Evaluation";

const cvStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'intake-cvs');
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
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOC, and DOCX files are allowed.'));
    }
  }
});

function generateSlug(title: string): string {
  const base = title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').substring(0, 40);
  const suffix = Math.random().toString(36).substring(2, 8);
  return `${base}-${suffix}`;
}

export function registerCampaignRoutes(app: Express) {

  // ==========================================
  // CAMPAIGN CRUD (Employer - Auth Required)
  // ==========================================

  app.post("/api/campaigns", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const { title, discipline, experienceMin, experienceMax, location, description, requiredTools, projectTypes, scenarioQuestion } = req.body;
      if (!title || !discipline) return res.status(400).json({ error: "Title and discipline are required" });

      const slug = generateSlug(title);
      const campaign = await storage.createCampaign({
        employerId: userId,
        title,
        slug,
        discipline,
        experienceMin: experienceMin || null,
        experienceMax: experienceMax || null,
        location: location || null,
        description: description || null,
        requiredTools: requiredTools || null,
        projectTypes: projectTypes || null,
        scenarioQuestion: scenarioQuestion || null,
        status: "active",
      });

      res.json(campaign);
    } catch (error: any) {
      console.error("Create campaign error:", error);
      res.status(500).json({ error: "Failed to create campaign", details: error.message });
    }
  });

  app.get("/api/campaigns", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const campaignsList = await storage.getCampaignsByEmployer(userId);
      res.json(campaignsList);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch campaigns" });
    }
  });

  app.get("/api/campaigns/:id", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const campaign = await storage.getCampaignById(req.params.id);
      if (!campaign || campaign.employerId !== userId) {
        return res.status(404).json({ error: "Campaign not found" });
      }
      res.json(campaign);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch campaign" });
    }
  });

  app.patch("/api/campaigns/:id", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const campaign = await storage.getCampaignById(req.params.id);
      if (!campaign || campaign.employerId !== userId) {
        return res.status(404).json({ error: "Campaign not found" });
      }

      const updated = await storage.updateCampaign(req.params.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to update campaign" });
    }
  });

  // ==========================================
  // CANDIDATE MANAGEMENT (Employer - Auth Required)
  // ==========================================

  app.get("/api/campaigns/:id/candidates", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const campaign = await storage.getCampaignById(req.params.id);
      if (!campaign || campaign.employerId !== userId) {
        return res.status(404).json({ error: "Campaign not found" });
      }

      const candidatesList = await storage.getCandidatesByCampaign(req.params.id);
      res.json(candidatesList);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch candidates" });
    }
  });

  app.get("/api/candidates/:id", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const candidate = await storage.getCandidateById(req.params.id);
      if (!candidate) return res.status(404).json({ error: "Candidate not found" });

      const campaign = await storage.getCampaignById(candidate.campaignId);
      if (!campaign || campaign.employerId !== userId) {
        return res.status(404).json({ error: "Candidate not found" });
      }

      res.json(candidate);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch candidate" });
    }
  });

  app.patch("/api/candidates/:id", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const candidate = await storage.getCandidateById(req.params.id);
      if (!candidate) return res.status(404).json({ error: "Candidate not found" });

      const campaign = await storage.getCampaignById(candidate.campaignId);
      if (!campaign || campaign.employerId !== userId) {
        return res.status(404).json({ error: "Candidate not found" });
      }

      const updated = await storage.updateCandidate(req.params.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to update candidate" });
    }
  });

  app.post("/api/candidates/:id/shortlist", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const candidate = await storage.getCandidateById(req.params.id);
      if (!candidate) return res.status(404).json({ error: "Candidate not found" });

      const campaign = await storage.getCampaignById(candidate.campaignId);
      if (!campaign || campaign.employerId !== userId) {
        return res.status(404).json({ error: "Candidate not found" });
      }

      const updated = await storage.updateCandidate(req.params.id, { status: "shortlisted" });
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to shortlist candidate" });
    }
  });

  app.post("/api/candidates/:id/reject", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const candidate = await storage.getCandidateById(req.params.id);
      if (!candidate) return res.status(404).json({ error: "Candidate not found" });

      const campaign = await storage.getCampaignById(candidate.campaignId);
      if (!campaign || campaign.employerId !== userId) {
        return res.status(404).json({ error: "Candidate not found" });
      }

      const updated = await storage.updateCandidate(req.params.id, { status: "rejected" });
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to reject candidate" });
    }
  });

  // ==========================================
  // LAYER 2 EVALUATION (Employer triggers for shortlisted)
  // ==========================================

  app.post("/api/candidates/:id/generate-layer2", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const candidate = await storage.getCandidateById(req.params.id);
      if (!candidate) return res.status(404).json({ error: "Candidate not found" });

      const campaign = await storage.getCampaignById(candidate.campaignId);
      if (!campaign || campaign.employerId !== userId) {
        return res.status(404).json({ error: "Candidate not found" });
      }

      if (candidate.status !== "shortlisted") {
        return res.status(400).json({ error: "Candidate must be shortlisted first" });
      }

      const scenarios = await generateLayer2Scenarios(candidate, campaign);
      res.json({ scenarios });
    } catch (error: any) {
      console.error("Layer 2 generation error:", error);
      res.status(500).json({ error: "Failed to generate evaluation scenarios" });
    }
  });

  app.post("/api/candidates/:id/submit-layer2", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const candidate = await storage.getCandidateById(req.params.id);
      if (!candidate) return res.status(404).json({ error: "Candidate not found" });

      const campaign = await storage.getCampaignById(candidate.campaignId);
      if (!campaign || campaign.employerId !== userId) {
        return res.status(404).json({ error: "Candidate not found" });
      }

      const { responses } = req.body;
      if (!responses || !Array.isArray(responses)) {
        return res.status(400).json({ error: "Responses array required" });
      }

      const assessment = await evaluateLayer2Response(candidate, campaign, responses);
      const updated = await storage.updateCandidate(req.params.id, {
        layer2Assessment: assessment,
        status: "advanced",
      });

      res.json(updated);
    } catch (error: any) {
      console.error("Layer 2 evaluation error:", error);
      res.status(500).json({ error: "Failed to evaluate responses" });
    }
  });

  // ==========================================
  // PUBLIC INTAKE ROUTES (No Auth Required)
  // ==========================================

  app.get("/api/intake/:slug", async (req, res) => {
    try {
      const campaign = await storage.getCampaignBySlug(req.params.slug);
      if (!campaign || campaign.status !== "active") {
        return res.status(404).json({ error: "Campaign not found or no longer active" });
      }

      res.json({
        id: campaign.id,
        title: campaign.title,
        discipline: campaign.discipline,
        location: campaign.location,
        description: campaign.description,
        experienceMin: campaign.experienceMin,
        experienceMax: campaign.experienceMax,
        requiredTools: campaign.requiredTools,
        projectTypes: campaign.projectTypes,
        scenarioQuestion: campaign.scenarioQuestion,
      });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch campaign" });
    }
  });

  app.post("/api/intake/:slug/upload-cv", cvUpload.single('cv'), async (req, res) => {
    try {
      const campaign = await storage.getCampaignBySlug(req.params.slug);
      if (!campaign || campaign.status !== "active") {
        return res.status(404).json({ error: "Campaign not found or no longer active" });
      }

      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const filePath = req.file.path;
      const cvFileUrl = `/uploads/intake-cvs/${req.file.filename}`;

      let parsedCv = null;
      try {
        parsedCv = await parseCVForIntake(filePath);
      } catch (parseError: any) {
        console.error("CV parsing failed:", parseError);
      }

      res.json({ cvFileUrl, parsedCv });
    } catch (error: any) {
      console.error("Intake CV upload error:", error);
      res.status(500).json({ error: "Failed to upload CV" });
    }
  });

  app.post("/api/intake/:slug/submit", async (req, res) => {
    try {
      const campaign = await storage.getCampaignBySlug(req.params.slug);
      if (!campaign || campaign.status !== "active") {
        return res.status(404).json({ error: "Campaign not found or no longer active" });
      }

      const { fullName, email, phone, cvFileUrl, parsedCv, confirmedData, intakeResponses } = req.body;
      if (!fullName || !email) {
        return res.status(400).json({ error: "Name and email are required" });
      }

      const layer1Scores = computeLayer1Scores(
        parsedCv || {},
        confirmedData || {},
        intakeResponses || {},
        campaign
      );

      const candidate = await storage.createCandidate({
        campaignId: campaign.id,
        fullName,
        email,
        phone: phone || null,
        cvFileUrl: cvFileUrl || null,
        parsedCv: parsedCv || null,
        confirmedData: confirmedData || null,
        intakeResponses: intakeResponses || null,
        layer1Scores,
        layer2Assessment: null,
        status: "screened",
        employerNotes: null,
      });

      res.json({ success: true, candidateId: candidate.id });
    } catch (error: any) {
      console.error("Intake submission error:", error);
      res.status(500).json({ error: "Failed to submit application" });
    }
  });

  // Serve uploaded CV files
  app.get("/uploads/intake-cvs/:filename", (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).json({ error: "Not authenticated" });

    const filePath = path.join(process.cwd(), 'uploads', 'intake-cvs', req.params.filename);
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).json({ error: "File not found" });
    }
  });
}
