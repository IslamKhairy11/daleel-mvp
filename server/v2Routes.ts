import { Router, Request, Response } from "express";
import { z } from "zod";
import { db } from "./storage";
import { 
  cdtProfiles, cdtSkillSignals, edtProfiles, edtRoleRealities,
  evidenceArtifacts, matchResultsV2, skillMaps, caseSimulations,
  SUPPORTED_INDUSTRIES, SUPPORTED_MARKETS,
  insertCdtProfileSchema, insertEdtProfileSchema, insertEdtRoleRealitySchema
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { getOrCreateSkillMap, getSkillMapById } from "./skillMapService";
import { getOrCreateCaseSimulation, getCaseById } from "./caseSimulationService";
import { evaluateTextResponse, evaluateArtifact, evaluateExternalLink, saveEvaluationResult } from "./evidenceEvaluator";
import { calculateMatch, saveMatchResult, runMatchingForRole } from "./matchingEngineV2";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = Router();

const uploadsDir = path.join(process.cwd(), "uploads", "evidence");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

const generateSkillMapSchema = z.object({
  role: z.string().min(2),
  industry: z.enum(SUPPORTED_INDUSTRIES),
  market: z.enum(SUPPORTED_MARKETS).optional().default("global"),
  seniorityLevel: z.enum(["entry", "junior", "mid", "senior", "lead", "principal", "executive"]).optional().default("mid"),
});

const generateCaseSchema = z.object({
  role: z.string().min(2),
  industry: z.enum(SUPPORTED_INDUSTRIES),
  seniorityLevel: z.enum(["entry", "junior", "mid", "senior", "lead", "principal", "executive"]),
  targetSkills: z.array(z.string()).min(1),
  skillMapId: z.string().optional(),
});

const submitEvidenceSchema = z.object({
  artifactType: z.enum(["file_upload", "external_link", "text_response", "tool_output"]),
  caseSimulationId: z.string().optional(),
  targetSkills: z.array(z.string()),
  description: z.string().optional(),
  textResponse: z.string().optional(),
  externalUrl: z.string().url().optional(),
  linkType: z.enum(["github", "behance", "dribbble", "linkedin", "portfolio", "drive", "other"]).optional(),
});

const evaluateEvidenceSchema = z.object({
  evidenceArtifactId: z.string(),
  context: z.string(),
  rubric: z.array(z.object({
    criteria: z.string(),
    weight: z.number(),
    scoringGuide: z.array(z.object({
      score: z.number(),
      description: z.string()
    }))
  })).optional()
});

router.post("/skill-maps/generate", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const parseResult = generateSkillMapSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { role, industry, market, seniorityLevel } = parseResult.data;
    const result = await getOrCreateSkillMap(role, industry, market, seniorityLevel);

    res.json({
      id: result.id,
      skills: result.skills,
      cached: result.cached,
      role,
      industry,
      market,
      seniorityLevel
    });
  } catch (error: any) {
    console.error("Error generating skill map:", error);
    res.status(500).json({ error: "Failed to generate skill map", message: error.message });
  }
});

router.get("/skill-maps/:id", async (req: Request, res: Response) => {
  try {
    const skillMap = await getSkillMapById(req.params.id);
    if (!skillMap) {
      return res.status(404).json({ error: "Skill map not found" });
    }
    res.json(skillMap);
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch skill map", message: error.message });
  }
});

router.post("/cases/generate", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const parseResult = generateCaseSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { role, industry, seniorityLevel, targetSkills, skillMapId } = parseResult.data;
    const result = await getOrCreateCaseSimulation(role, industry, seniorityLevel, targetSkills, skillMapId);

    res.json({
      id: result.id,
      case: result.case,
      cached: result.cached
    });
  } catch (error: any) {
    console.error("Error generating case simulation:", error);
    res.status(500).json({ error: "Failed to generate case simulation", message: error.message });
  }
});

router.get("/cases/:id", async (req: Request, res: Response) => {
  try {
    const caseRecord = await getCaseById(req.params.id);
    if (!caseRecord) {
      return res.status(404).json({ error: "Case not found" });
    }
    res.json(caseRecord);
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch case", message: error.message });
  }
});

router.post("/evidence/upload", upload.single("file"), async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const body = {
      ...req.body,
      targetSkills: JSON.parse(req.body.targetSkills || "[]")
    };
    
    const parseResult = submitEvidenceSchema.safeParse(body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { artifactType, caseSimulationId, targetSkills, description, textResponse, externalUrl, linkType } = parseResult.data;
    const userId = session.userId;

    const [cdtProfile] = await db
      .select()
      .from(cdtProfiles)
      .where(eq(cdtProfiles.userId, userId))
      .limit(1);

    const [artifact] = await db
      .insert(evidenceArtifacts)
      .values({
        userId,
        cdtProfileId: cdtProfile?.id || null,
        caseSimulationId: caseSimulationId || null,
        artifactType,
        fileUrl: req.file ? `/uploads/evidence/${req.file.filename}` : null,
        fileName: req.file?.originalname || null,
        fileType: req.file?.mimetype || null,
        fileSize: req.file?.size || null,
        externalUrl: externalUrl || null,
        linkType: linkType || null,
        textResponse: textResponse || null,
        targetSkills,
        description: description || null,
        status: "pending"
      })
      .returning();

    res.json({
      id: artifact.id,
      status: artifact.status,
      message: "Evidence submitted successfully"
    });
  } catch (error: any) {
    console.error("Error uploading evidence:", error);
    res.status(500).json({ error: "Failed to upload evidence", message: error.message });
  }
});

router.post("/evidence/evaluate", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const parseResult = evaluateEvidenceSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { evidenceArtifactId, context, rubric } = parseResult.data;
    const userId = session.userId;

    const [artifact] = await db
      .select()
      .from(evidenceArtifacts)
      .where(and(eq(evidenceArtifacts.id, evidenceArtifactId), eq(evidenceArtifacts.userId, userId)))
      .limit(1);

    if (!artifact) {
      return res.status(404).json({ error: "Evidence artifact not found" });
    }

    const skillName = artifact.targetSkills?.[0] || "General";
    let evaluation;

    const defaultRubric = rubric || [
      { criteria: "Relevance", weight: 0.3, scoringGuide: [{ score: 1, description: "Not relevant" }, { score: 3, description: "Somewhat relevant" }, { score: 5, description: "Highly relevant" }] },
      { criteria: "Quality", weight: 0.4, scoringGuide: [{ score: 1, description: "Poor quality" }, { score: 3, description: "Acceptable quality" }, { score: 5, description: "Excellent quality" }] },
      { criteria: "Completeness", weight: 0.3, scoringGuide: [{ score: 1, description: "Incomplete" }, { score: 3, description: "Mostly complete" }, { score: 5, description: "Fully complete" }] }
    ];

    if (artifact.artifactType === "text_response" && artifact.textResponse) {
      evaluation = await evaluateTextResponse(artifact.textResponse, skillName, context, defaultRubric);
    } else if (artifact.artifactType === "file_upload" && artifact.fileUrl) {
      evaluation = await evaluateArtifact(artifact.description || "", artifact.fileType || "unknown", skillName, context);
    } else if (artifact.artifactType === "external_link" && artifact.externalUrl) {
      evaluation = await evaluateExternalLink(artifact.externalUrl, artifact.linkType || "other", artifact.description || "", skillName);
    } else {
      return res.status(400).json({ error: "Artifact type not supported for evaluation" });
    }

    const resultId = await saveEvaluationResult(evidenceArtifactId, userId, evaluation);

    res.json({
      evaluationId: resultId,
      evaluation
    });
  } catch (error: any) {
    console.error("Error evaluating evidence:", error);
    res.status(500).json({ error: "Failed to evaluate evidence", message: error.message });
  }
});

router.get("/cdt/profile", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const [profile] = await db
      .select()
      .from(cdtProfiles)
      .where(eq(cdtProfiles.userId, session.userId))
      .limit(1);

    if (!profile) {
      return res.json({ exists: false });
    }

    const signals = await db
      .select()
      .from(cdtSkillSignals)
      .where(eq(cdtSkillSignals.cdtProfileId, profile.id));

    res.json({ exists: true, profile, signals });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch CDT profile", message: error.message });
  }
});

router.post("/cdt/profile", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const userId = session.userId;
    const [existing] = await db
      .select()
      .from(cdtProfiles)
      .where(eq(cdtProfiles.userId, userId))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(cdtProfiles)
        .set({
          ...req.body,
          updatedAt: new Date()
        })
        .where(eq(cdtProfiles.id, existing.id))
        .returning();
      return res.json(updated);
    }

    const [created] = await db
      .insert(cdtProfiles)
      .values({
        userId,
        ...req.body
      })
      .returning();

    res.json(created);
  } catch (error: any) {
    console.error("Error saving CDT profile:", error);
    res.status(500).json({ error: "Failed to save CDT profile", message: error.message });
  }
});

router.get("/edt/profile", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const [profile] = await db
      .select()
      .from(edtProfiles)
      .where(eq(edtProfiles.employerId, session.userId))
      .limit(1);

    if (!profile) {
      return res.json({ exists: false });
    }

    const roles = await db
      .select()
      .from(edtRoleRealities)
      .where(eq(edtRoleRealities.edtProfileId, profile.id));

    res.json({ exists: true, profile, roles });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch EDT profile", message: error.message });
  }
});

router.post("/edt/profile", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const employerId = session.userId;
    const [existing] = await db
      .select()
      .from(edtProfiles)
      .where(eq(edtProfiles.employerId, employerId))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(edtProfiles)
        .set({
          ...req.body,
          updatedAt: new Date()
        })
        .where(eq(edtProfiles.id, existing.id))
        .returning();
      return res.json(updated);
    }

    const [created] = await db
      .insert(edtProfiles)
      .values({
        employerId,
        ...req.body
      })
      .returning();

    res.json(created);
  } catch (error: any) {
    console.error("Error saving EDT profile:", error);
    res.status(500).json({ error: "Failed to save EDT profile", message: error.message });
  }
});

router.post("/edt/roles", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const [edtProfile] = await db
      .select()
      .from(edtProfiles)
      .where(eq(edtProfiles.employerId, session.userId))
      .limit(1);

    if (!edtProfile) {
      return res.status(400).json({ error: "EDT profile not found. Create company profile first." });
    }

    const [created] = await db
      .insert(edtRoleRealities)
      .values({
        edtProfileId: edtProfile.id,
        ...req.body
      })
      .returning();

    res.json(created);
  } catch (error: any) {
    console.error("Error creating role reality:", error);
    res.status(500).json({ error: "Failed to create role reality", message: error.message });
  }
});

router.get("/edt/roles/:id", async (req: Request, res: Response) => {
  try {
    const [role] = await db
      .select()
      .from(edtRoleRealities)
      .where(eq(edtRoleRealities.id, req.params.id))
      .limit(1);

    if (!role) {
      return res.status(404).json({ error: "Role not found" });
    }
    res.json(role);
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch role", message: error.message });
  }
});

router.post("/match/calculate", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { cdtProfileId, edtRoleRealityId, weights } = req.body;

    if (!cdtProfileId || !edtRoleRealityId) {
      return res.status(400).json({ error: "cdtProfileId and edtRoleRealityId are required" });
    }

    const calculation = await calculateMatch(cdtProfileId, edtRoleRealityId, weights);
    const matchId = await saveMatchResult(cdtProfileId, edtRoleRealityId, calculation, weights);

    res.json({
      matchId,
      ...calculation
    });
  } catch (error: any) {
    console.error("Error calculating match:", error);
    res.status(500).json({ error: "Failed to calculate match", message: error.message });
  }
});

router.post("/match/run-for-role", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { edtRoleRealityId, weights } = req.body;

    if (!edtRoleRealityId) {
      return res.status(400).json({ error: "edtRoleRealityId is required" });
    }

    const results = await runMatchingForRole(edtRoleRealityId, weights);

    res.json({
      roleId: edtRoleRealityId,
      matchCount: results.length,
      matches: results
    });
  } catch (error: any) {
    console.error("Error running matches:", error);
    res.status(500).json({ error: "Failed to run matches", message: error.message });
  }
});

router.get("/match/results", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { edtRoleRealityId, cdtProfileId } = req.query;

    let query = db.select().from(matchResultsV2);

    if (edtRoleRealityId) {
      query = query.where(eq(matchResultsV2.edtRoleRealityId, edtRoleRealityId as string)) as any;
    }

    if (cdtProfileId) {
      query = query.where(eq(matchResultsV2.cdtProfileId, cdtProfileId as string)) as any;
    }

    const results = await query.orderBy(desc(matchResultsV2.overallMatchScore));

    res.json(results);
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch match results", message: error.message });
  }
});

router.get("/industries", (req: Request, res: Response) => {
  res.json({
    industries: SUPPORTED_INDUSTRIES,
    markets: SUPPORTED_MARKETS
  });
});

export default router;
