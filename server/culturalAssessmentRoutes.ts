import { Router, Request, Response } from "express";
import { storage } from "./storage";
import { evaluateAssessmentWithAI, ASSESSMENT_QUESTIONS, CulturalAssessmentResult } from "./culturalAssessmentService";
import { z } from "zod";

const router = Router();

router.get("/questions", (req: Request, res: Response) => {
  res.json(ASSESSMENT_QUESTIONS);
});

const submitResponsesSchema = z.object({
  responses: z.array(z.object({
    questionId: z.string(),
    answer: z.union([z.number(), z.string()]),
  })),
});

router.post("/submit", async (req: Request, res: Response) => {
  try {
    const userId = (req.session as any)?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validation = submitResponsesSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: "Invalid request body", details: validation.error });
    }

    const { responses } = validation.data;

    const profile = await storage.getProfileByUserId(userId);

    const result = await evaluateAssessmentWithAI(responses);

    const assessment = await storage.createCulturalAssessment({
      userId,
      profileId: profile?.id,
      status: "completed",
      responses,
      workPersonality: result.work_personality,
      workStyle: result.work_style,
      teamBehavior: result.team_behavior,
      communicationStyle: result.communication_style,
      valuesProfile: result.values_profile,
      pressureProfile: result.pressure_profile,
      motivationDrivers: result.motivation_drivers,
      culturalFitVector: result.cultural_fit_vector,
    });

    if (profile) {
      await storage.updateTalentDataCulturalAssessment(profile.id, result);
    }

    res.json({
      success: true,
      assessmentId: assessment.id,
      result,
    });
  } catch (error: any) {
    console.error("Error submitting cultural assessment:", error);
    res.status(500).json({ error: "Failed to submit assessment", details: error.message });
  }
});

router.get("/result", async (req: Request, res: Response) => {
  try {
    const userId = (req.session as any)?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const assessment = await storage.getCulturalAssessmentByUserId(userId);
    if (!assessment) {
      return res.status(404).json({ error: "No assessment found" });
    }

    res.json(assessment);
  } catch (error: any) {
    console.error("Error fetching assessment result:", error);
    res.status(500).json({ error: "Failed to fetch assessment result" });
  }
});

router.get("/result/:userId", async (req: Request, res: Response) => {
  try {
    const assessment = await storage.getCulturalAssessmentByUserId(req.params.userId);
    if (!assessment) {
      return res.status(404).json({ error: "No assessment found" });
    }

    res.json({
      culturalFitVector: assessment.culturalFitVector,
      workPersonality: assessment.workPersonality,
      teamBehavior: assessment.teamBehavior,
      communicationStyle: assessment.communicationStyle,
      valuesProfile: assessment.valuesProfile,
      pressureProfile: assessment.pressureProfile,
      motivationDrivers: assessment.motivationDrivers,
    });
  } catch (error: any) {
    console.error("Error fetching assessment result:", error);
    res.status(500).json({ error: "Failed to fetch assessment result" });
  }
});

export default router;
