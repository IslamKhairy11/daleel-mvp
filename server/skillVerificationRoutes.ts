import { Router, Request, Response } from "express";
import { skillVerificationService, type VerificationSession } from "./skillVerificationService";

const router = Router();

router.get("/skills", async (req: Request, res: Response) => {
  try {
    const skills = await skillVerificationService.getAllSkills();
    res.json(skills);
  } catch (error: any) {
    console.error("Error fetching skills:", error);
    res.status(500).json({ error: "Failed to fetch skills" });
  }
});

router.get("/skills/:skillId", async (req: Request, res: Response) => {
  try {
    const skill = await skillVerificationService.getSkillById(req.params.skillId);
    if (!skill) {
      return res.status(404).json({ error: "Skill not found" });
    }
    res.json(skill);
  } catch (error: any) {
    console.error("Error fetching skill:", error);
    res.status(500).json({ error: "Failed to fetch skill" });
  }
});

router.get("/skills/:skillId/scenario", async (req: Request, res: Response) => {
  try {
    const scenario = await skillVerificationService.getScenarioForSkill(req.params.skillId);
    if (!scenario) {
      return res.status(404).json({ error: "No scenario available for this skill" });
    }
    res.json({
      id: scenario.id,
      scenarioText: scenario.scenarioText,
      options: scenario.options,
      timeLimitSeconds: scenario.timeLimitSeconds,
      difficulty: scenario.difficulty,
    });
  } catch (error: any) {
    console.error("Error fetching scenario:", error);
    res.status(500).json({ error: "Failed to fetch scenario" });
  }
});

router.post("/skills/verify", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { skillId, scenarioResponse, evidence, selfReport } = req.body;

    if (!skillId) {
      return res.status(400).json({ error: "Skill ID is required" });
    }

    const verificationSession: VerificationSession = {
      userId: session.userId,
      skillId,
      signals: {},
    };

    const startTime = Date.now();

    if (scenarioResponse) {
      const scenario = await skillVerificationService.getScenarioForSkill(skillId);
      if (scenario) {
        const scenarioScore = skillVerificationService.calculateScenarioScore(
          scenarioResponse.selectedOptionId,
          scenario.options as any[]
        );
        
        await skillVerificationService.recordSignal(
          session.userId,
          skillId,
          "scenario",
          {
            scenarioId: scenario.id,
            selectedOptionId: scenarioResponse.selectedOptionId,
          },
          scenarioScore,
          { responseTimeMs: Date.now() - startTime }
        );

        verificationSession.signals.scenario = {
          score: scenarioScore,
          optionId: scenarioResponse.selectedOptionId,
          responseTimeMs: Date.now() - startTime,
        };
      }
    }

    if (evidence) {
      const evidenceScore = skillVerificationService.calculateEvidenceScore({
        hasEvidence: true,
        description: evidence.description,
        fileMetadata: evidence.fileMetadata,
      });

      await skillVerificationService.recordSignal(
        session.userId,
        skillId,
        "evidence",
        {
          evidenceType: evidence.type,
          evidenceDescription: evidence.description,
          fileMetadata: evidence.fileMetadata,
        },
        evidenceScore
      );

      verificationSession.signals.evidence = {
        score: evidenceScore,
        description: evidence.description,
        fileMetadata: evidence.fileMetadata,
      };
    }

    if (selfReport) {
      const selfReportScore = skillVerificationService.calculateSelfReportScore({
        yearsExperience: selfReport.yearsExperience,
        toolsUsed: selfReport.toolsUsed || [],
        projectCount: selfReport.projectCount || 0,
      });

      await skillVerificationService.recordSignal(
        session.userId,
        skillId,
        "self_report",
        {
          yearsExperience: selfReport.yearsExperience,
          toolsUsed: selfReport.toolsUsed,
          projectCount: selfReport.projectCount,
        },
        selfReportScore
      );

      verificationSession.signals.selfReport = {
        score: selfReportScore,
        yearsExperience: selfReport.yearsExperience,
        toolsUsed: selfReport.toolsUsed || [],
        projectCount: selfReport.projectCount || 0,
      };
    }

    const result = await skillVerificationService.calculateConfidenceScore(verificationSession);

    await skillVerificationService.saveSkillScore(session.userId, result);

    res.json(result);
  } catch (error: any) {
    console.error("Error verifying skill:", error);
    res.status(500).json({ error: "Failed to verify skill" });
  }
});

router.get("/skills/user/:userId", async (req: Request, res: Response) => {
  try {
    const scores = await skillVerificationService.getUserSkillScores(req.params.userId);
    res.json(scores);
  } catch (error: any) {
    console.error("Error fetching user skills:", error);
    res.status(500).json({ error: "Failed to fetch user skills" });
  }
});

router.get("/skills/my-scores", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const scores = await skillVerificationService.getUserSkillScores(session.userId);
    res.json(scores);
  } catch (error: any) {
    console.error("Error fetching my skills:", error);
    res.status(500).json({ error: "Failed to fetch your skills" });
  }
});

router.get("/skills/benchmark/:roleName", async (req: Request, res: Response) => {
  try {
    const benchmarks = await skillVerificationService.getBenchmarksForRole(req.params.roleName);
    res.json(benchmarks);
  } catch (error: any) {
    console.error("Error fetching benchmarks:", error);
    res.status(500).json({ error: "Failed to fetch benchmarks" });
  }
});

router.get("/skills/compare/:roleName", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const comparison = await skillVerificationService.compareUserToBenchmarks(
      session.userId,
      req.params.roleName
    );
    res.json(comparison);
  } catch (error: any) {
    console.error("Error comparing to benchmarks:", error);
    res.status(500).json({ error: "Failed to compare to benchmarks" });
  }
});

router.get("/roles", async (req: Request, res: Response) => {
  try {
    const roles = [
      "BIM Manager",
      "Structural Engineer",
      "MEP Engineer",
      "Project Manager",
      "Architect",
      "CAD Operator",
      "Revit Specialist",
    ];
    res.json(roles);
  } catch (error: any) {
    console.error("Error fetching roles:", error);
    res.status(500).json({ error: "Failed to fetch roles" });
  }
});

export default router;
