import { Router, Request, Response } from "express";
import { z } from "zod";
import { roleBasedVerificationEngine } from "./roleBasedVerificationEngine";

const router = Router();

const signalInputSchema = z.object({
  skillId: z.string(),
  roleId: z.string().optional().nullable(),
  signalType: z.enum(['scenario', 'evidence', 'self_report', 'behavioral', 'market_calibration']),
  inputData: z.any(),
  score: z.number().min(0).max(1),
  confidenceScore: z.number().min(0).max(1).optional(),
  metadata: z.any().optional(),
});

const verifySkillSchema = z.object({
  skillId: z.string(),
  roleId: z.string().optional(),
  signals: z.object({
    scenario: z.object({
      scenarioId: z.string(),
      selectedOptionId: z.string(),
      responseTimeMs: z.number().optional(),
    }).optional(),
    evidence: z.object({
      hasEvidence: z.boolean().optional(),
      portfolioLinks: z.array(z.string()).optional(),
      certifications: z.array(z.string()).optional(),
      projectDescriptions: z.array(z.string()).optional(),
    }).optional(),
    selfReport: z.object({
      yearsExperience: z.number().min(0).optional(),
      projectCount: z.number().min(0).optional(),
      proficiencyLevel: z.string().optional(),
    }).optional(),
    behavioral: z.object({
      responses: z.array(z.object({
        questionId: z.string().optional(),
        score: z.number().min(0).max(1).optional(),
        answer: z.union([z.string(), z.number()]).optional(),
      })).optional(),
    }).optional(),
    marketCalibration: z.object({
      knowledgeScore: z.number().min(0).max(1).optional(),
    }).optional(),
  }).passthrough(),
});

const verifyRoleSchema = z.object({
  roleId: z.string(),
  market: z.string().optional(),
  skillVerifications: z.array(z.object({
    skillId: z.string(),
    signals: z.any(),
  })),
  culturalAssessment: z.object({
    responses: z.array(z.object({
      traitId: z.string(),
      response: z.union([z.string(), z.number()]),
      assessmentMethod: z.string(),
      score: z.union([z.string(), z.number()]),
    })),
  }).optional(),
});

const culturalAssessmentSchema = z.object({
  responses: z.array(z.object({
    traitId: z.string(),
    response: z.union([z.string(), z.number()]),
    assessmentMethod: z.string().optional(),
    score: z.union([z.string(), z.number()]).optional(),
  })),
});

router.get("/roles", async (req: Request, res: Response) => {
  try {
    const { market } = req.query;
    const roles = await roleBasedVerificationEngine.getAllRoles(market as string | undefined);
    res.json(roles);
  } catch (error: any) {
    console.error("Error fetching roles:", error);
    res.status(500).json({ error: "Failed to fetch roles" });
  }
});

router.get("/roles/:roleId", async (req: Request, res: Response) => {
  try {
    const { roleId } = req.params;
    const role = await roleBasedVerificationEngine.getRoleById(roleId);
    if (!role) {
      return res.status(404).json({ error: "Role not found" });
    }
    res.json(role);
  } catch (error: any) {
    console.error("Error fetching role:", error);
    res.status(500).json({ error: "Failed to fetch role" });
  }
});

router.get("/roles/:roleId/skills", async (req: Request, res: Response) => {
  try {
    const { roleId } = req.params;
    const roleSkills = await roleBasedVerificationEngine.getRoleSkills(roleId);
    res.json(roleSkills);
  } catch (error: any) {
    console.error("Error fetching role skills:", error);
    res.status(500).json({ error: "Failed to fetch role skills" });
  }
});

router.get("/roles/:roleId/cultural-requirements", async (req: Request, res: Response) => {
  try {
    const { roleId } = req.params;
    const requirements = await roleBasedVerificationEngine.getRoleCulturalRequirements(roleId);
    res.json(requirements);
  } catch (error: any) {
    console.error("Error fetching cultural requirements:", error);
    res.status(500).json({ error: "Failed to fetch cultural requirements" });
  }
});

router.get("/skills/:skillId/scenarios", async (req: Request, res: Response) => {
  try {
    const { skillId } = req.params;
    const { roleId, market } = req.query;
    const scenarios = await roleBasedVerificationEngine.getScenariosForSkillAndRole(
      skillId,
      roleId as string | undefined,
      market as string | undefined
    );
    res.json(scenarios);
  } catch (error: any) {
    console.error("Error fetching scenarios:", error);
    res.status(500).json({ error: "Failed to fetch scenarios" });
  }
});

router.get("/cultural-traits", async (req: Request, res: Response) => {
  try {
    const { category } = req.query;
    const traits = await roleBasedVerificationEngine.getCulturalTraits(category as string | undefined);
    res.json(traits);
  } catch (error: any) {
    console.error("Error fetching cultural traits:", error);
    res.status(500).json({ error: "Failed to fetch cultural traits" });
  }
});

router.post("/signals", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const parseResult = signalInputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { skillId, roleId, signalType, inputData, score, confidenceScore, metadata } = parseResult.data;

    const signal = await roleBasedVerificationEngine.recordSignal(
      session.userId,
      skillId,
      roleId || null,
      signalType,
      inputData,
      score,
      confidenceScore,
      metadata
    );

    res.json(signal);
  } catch (error: any) {
    console.error("Error recording signal:", error);
    res.status(500).json({ error: "Failed to record signal" });
  }
});

router.post("/verify-skill", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const parseResult = verifySkillSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { skillId, roleId, signals } = parseResult.data;

    const processedSignals: any = {};

    if (signals.scenario) {
      const scenarios = await roleBasedVerificationEngine.getScenariosForSkillAndRole(skillId, roleId);
      const scenario = scenarios.find(s => s.id === signals.scenario.scenarioId);
      if (scenario) {
        const { score, tradeoffs } = roleBasedVerificationEngine.calculateScenarioScore(
          signals.scenario.selectedOptionId,
          scenario.options as any[]
        );
        processedSignals.scenario = { 
          ...signals.scenario, 
          score,
          tradeoffs 
        };

        await roleBasedVerificationEngine.recordSignal(
          session.userId, skillId, roleId, 'scenario',
          signals.scenario, score, undefined,
          { responseTimeMs: signals.scenario.responseTimeMs }
        );
      }
    }

    if (signals.evidence) {
      const { score, coverage } = roleBasedVerificationEngine.calculateEvidenceScore(signals.evidence);
      processedSignals.evidence = { ...signals.evidence, score };

      await roleBasedVerificationEngine.recordSignal(
        session.userId, skillId, roleId, 'evidence',
        signals.evidence, score, coverage, undefined
      );
    }

    if (signals.selfReport) {
      const score = roleBasedVerificationEngine.calculateSelfReportScore(signals.selfReport);
      processedSignals.selfReport = { ...signals.selfReport, score };

      await roleBasedVerificationEngine.recordSignal(
        session.userId, skillId, roleId, 'self_report',
        signals.selfReport, score, undefined, undefined
      );
    }

    if (signals.behavioral) {
      const score = roleBasedVerificationEngine.calculateBehavioralScore(
        signals.behavioral.response,
        signals.behavioral.assessmentMethod
      );
      processedSignals.behavioral = { ...signals.behavioral, score };

      await roleBasedVerificationEngine.recordSignal(
        session.userId, skillId, roleId, 'behavioral',
        signals.behavioral, score, undefined, undefined
      );
    }

    if (signals.marketCalibration) {
      const score = roleBasedVerificationEngine.calculateMarketCalibrationScore(signals.marketCalibration);
      processedSignals.marketCalibration = { ...signals.marketCalibration, score };

      await roleBasedVerificationEngine.recordSignal(
        session.userId, skillId, roleId, 'market_calibration',
        signals.marketCalibration, score, undefined, undefined
      );
    }

    const roleSkills = roleId ? await roleBasedVerificationEngine.getRoleSkills(roleId) : [];
    const roleSkill = roleSkills.find(rs => rs.skillId === skillId);

    const result = await roleBasedVerificationEngine.calculateSkillConfidence(
      { skillId, signals: processedSignals },
      roleSkill
    );

    await roleBasedVerificationEngine.saveSkillScore(session.userId, result, roleId);

    res.json(result);
  } catch (error: any) {
    console.error("Error verifying skill:", error);
    res.status(500).json({ error: "Failed to verify skill" });
  }
});

router.post("/verify-role", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const parseResult = verifyRoleSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { roleId, market, skillVerifications, culturalAssessment } = parseResult.data;

    const verificationSession = {
      userId: session.userId,
      roleId,
      market: market || 'global',
      skillVerifications: skillVerifications || [],
      culturalAssessment,
    };

    const result = await roleBasedVerificationEngine.calculateRoleVerification(verificationSession);

    for (const skillResult of result.skillResults) {
      await roleBasedVerificationEngine.saveSkillScore(session.userId, skillResult, roleId);
    }

    if (culturalAssessment?.responses) {
      await roleBasedVerificationEngine.saveCulturalScores(session.userId, culturalAssessment.responses);
    }

    res.json(result);
  } catch (error: any) {
    console.error("Error verifying role:", error);
    res.status(500).json({ error: "Failed to verify role" });
  }
});

router.get("/user/cultural-profile", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const profile = await roleBasedVerificationEngine.getUserCulturalProfile(session.userId);
    res.json(profile);
  } catch (error: any) {
    console.error("Error fetching cultural profile:", error);
    res.status(500).json({ error: "Failed to fetch cultural profile" });
  }
});

router.post("/cultural-assessment", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const parseResult = culturalAssessmentSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { responses } = parseResult.data;

    const processedResponses = responses.map((r: any) => {
      const score = roleBasedVerificationEngine.calculateBehavioralScore(
        r.response,
        r.assessmentMethod || 'likert'
      );
      return { ...r, score };
    });

    await roleBasedVerificationEngine.saveCulturalScores(session.userId, processedResponses);

    res.json({ success: true, responses: processedResponses });
  } catch (error: any) {
    console.error("Error saving cultural assessment:", error);
    res.status(500).json({ error: "Failed to save cultural assessment" });
  }
});

export default router;
