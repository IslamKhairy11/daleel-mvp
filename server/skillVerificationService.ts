import { db } from "./storage";
import { 
  skills, skillScenarios, skillSignals, skillScores, skillBenchmarks,
  type Skill, type SkillScenario, type SkillSignal, type SkillScore, type SkillBenchmark
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";

const SCORING_WEIGHTS = {
  scenario: 0.50,
  evidence: 0.30,
  selfReport: 0.20,
};

const EXPERIENCE_SCORE_MAP: Record<string, number> = {
  "0-1": 0.2,
  "1-3": 0.4,
  "3-5": 0.6,
  "5-10": 0.8,
  "10+": 1.0,
};

export interface VerificationSession {
  userId: string;
  skillId: string;
  signals: {
    scenario?: { score: number; optionId: string; responseTimeMs: number };
    evidence?: { score: number; description: string; fileMetadata?: any };
    selfReport?: { score: number; yearsExperience: string; toolsUsed: string[]; projectCount: number };
  };
}

export interface VerificationResult {
  skillId: string;
  skillName: string;
  confidenceScore: number;
  signalBreakdown: {
    scenarioScore: number;
    scenarioWeight: number;
    evidenceScore: number;
    evidenceWeight: number;
    selfReportScore: number;
    selfReportWeight: number;
  };
  explanation: string;
  verificationStatus: "verified" | "pending";
  benchmarkComparison?: {
    roleName: string;
    meetsMinimum: boolean;
    meetsTarget: boolean;
    percentile?: number;
  }[];
}

export class SkillVerificationService {
  async getAllSkills(): Promise<Skill[]> {
    return db.select().from(skills).where(eq(skills.isActive, true));
  }

  async getSkillById(skillId: string): Promise<Skill | null> {
    const [skill] = await db.select().from(skills).where(eq(skills.id, skillId));
    return skill || null;
  }

  async getScenarioForSkill(skillId: string): Promise<SkillScenario | null> {
    const scenarios = await db
      .select()
      .from(skillScenarios)
      .where(and(eq(skillScenarios.skillId, skillId), eq(skillScenarios.isActive, true)));
    
    if (scenarios.length === 0) return null;
    return scenarios[Math.floor(Math.random() * scenarios.length)];
  }

  async recordSignal(
    userId: string,
    skillId: string,
    signalType: "scenario" | "evidence" | "self_report",
    inputData: any,
    score: number,
    metadata?: any
  ): Promise<SkillSignal> {
    const [signal] = await db
      .insert(skillSignals)
      .values({
        userId,
        skillId,
        signalType,
        inputData,
        score,
        metadata,
      })
      .returning();
    return signal;
  }

  calculateScenarioScore(selectedOptionId: string, options: any[]): number {
    const selected = options.find((o: any) => o.id === selectedOptionId);
    return selected?.score || 0;
  }

  calculateEvidenceScore(evidenceData: {
    hasEvidence: boolean;
    description?: string;
    fileMetadata?: any;
  }): number {
    if (!evidenceData.hasEvidence) return 0;
    
    let score = 0.5;
    
    if (evidenceData.description && evidenceData.description.length > 50) {
      score += 0.2;
    }
    if (evidenceData.description && evidenceData.description.length > 150) {
      score += 0.1;
    }
    if (evidenceData.fileMetadata) {
      score += 0.2;
    }
    
    return Math.min(score, 1.0);
  }

  calculateSelfReportScore(selfReportData: {
    yearsExperience: string;
    toolsUsed: string[];
    projectCount: number;
  }): number {
    const experienceScore = EXPERIENCE_SCORE_MAP[selfReportData.yearsExperience] || 0.3;
    
    const toolsScore = Math.min(selfReportData.toolsUsed.length / 5, 1.0);
    
    const projectScore = Math.min(selfReportData.projectCount / 10, 1.0);
    
    return (experienceScore * 0.5) + (toolsScore * 0.25) + (projectScore * 0.25);
  }

  async calculateConfidenceScore(session: VerificationSession): Promise<VerificationResult> {
    const skill = await this.getSkillById(session.skillId);
    if (!skill) throw new Error("Skill not found");

    const scenarioScore = session.signals.scenario?.score || 0;
    const evidenceScore = session.signals.evidence?.score || 0;
    const selfReportScore = session.signals.selfReport?.score || 0;

    let totalWeight = 0;
    let weightedSum = 0;

    if (session.signals.scenario) {
      weightedSum += scenarioScore * SCORING_WEIGHTS.scenario;
      totalWeight += SCORING_WEIGHTS.scenario;
    }
    if (session.signals.evidence) {
      weightedSum += evidenceScore * SCORING_WEIGHTS.evidence;
      totalWeight += SCORING_WEIGHTS.evidence;
    }
    if (session.signals.selfReport) {
      weightedSum += selfReportScore * SCORING_WEIGHTS.selfReport;
      totalWeight += SCORING_WEIGHTS.selfReport;
    }

    const confidenceScore = totalWeight > 0 ? weightedSum / totalWeight : 0;

    const signalBreakdown = {
      scenarioScore,
      scenarioWeight: SCORING_WEIGHTS.scenario,
      evidenceScore,
      evidenceWeight: SCORING_WEIGHTS.evidence,
      selfReportScore,
      selfReportWeight: SCORING_WEIGHTS.selfReport,
    };

    const benchmarks = await db
      .select()
      .from(skillBenchmarks)
      .where(eq(skillBenchmarks.skillId, session.skillId));

    const benchmarkComparison = benchmarks.map((b) => ({
      roleName: b.roleName,
      meetsMinimum: confidenceScore >= b.minimumScore,
      meetsTarget: confidenceScore >= b.targetScore,
    }));

    const explanation = this.generateExplanation(skill.skillName, signalBreakdown, confidenceScore);

    return {
      skillId: session.skillId,
      skillName: skill.skillName,
      confidenceScore: Math.round(confidenceScore * 100) / 100,
      signalBreakdown,
      explanation,
      verificationStatus: confidenceScore >= 0.5 ? "verified" : "pending",
      benchmarkComparison,
    };
  }

  private generateExplanation(
    skillName: string,
    breakdown: VerificationResult["signalBreakdown"],
    score: number
  ): string {
    const percentage = Math.round(score * 100);
    const level = score >= 0.8 ? "strong" : score >= 0.6 ? "solid" : score >= 0.4 ? "developing" : "foundational";
    
    let explanation = `Your ${skillName} confidence score is ${percentage}%, indicating ${level} proficiency. `;
    
    if (breakdown.scenarioScore >= 0.7) {
      explanation += "You demonstrated excellent decision-making in the scenario assessment. ";
    } else if (breakdown.scenarioScore >= 0.4) {
      explanation += "Your scenario responses show good understanding with room for growth. ";
    }
    
    if (breakdown.evidenceScore >= 0.6) {
      explanation += "Your evidence submission strengthened your verification. ";
    }
    
    if (breakdown.selfReportScore >= 0.6) {
      explanation += "Your experience profile aligns well with industry expectations.";
    }
    
    return explanation.trim();
  }

  async saveSkillScore(
    userId: string,
    result: VerificationResult
  ): Promise<SkillScore> {
    const existing = await db
      .select()
      .from(skillScores)
      .where(and(eq(skillScores.userId, userId), eq(skillScores.skillId, result.skillId)));

    if (existing.length > 0) {
      const [updated] = await db
        .update(skillScores)
        .set({
          confidenceScore: result.confidenceScore,
          signalBreakdown: result.signalBreakdown,
          verificationStatus: result.verificationStatus,
          lastVerifiedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(skillScores.id, existing[0].id))
        .returning();
      return updated;
    }

    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 12);

    const [newScore] = await db
      .insert(skillScores)
      .values({
        userId,
        skillId: result.skillId,
        confidenceScore: result.confidenceScore,
        signalBreakdown: result.signalBreakdown,
        verificationStatus: result.verificationStatus,
        lastVerifiedAt: new Date(),
        expiresAt,
      })
      .returning();
    return newScore;
  }

  async getUserSkillScores(userId: string): Promise<(SkillScore & { skill: Skill })[]> {
    const scores = await db
      .select()
      .from(skillScores)
      .where(eq(skillScores.userId, userId))
      .orderBy(desc(skillScores.confidenceScore));

    const result = await Promise.all(
      scores.map(async (score: SkillScore) => {
        const skill = await this.getSkillById(score.skillId);
        return { ...score, skill: skill! };
      })
    );

    return result.filter((r: SkillScore & { skill: Skill | null }) => r.skill) as (SkillScore & { skill: Skill })[];
  }

  async getBenchmarksForRole(roleName: string): Promise<(SkillBenchmark & { skill: Skill })[]> {
    const benchmarks = await db
      .select()
      .from(skillBenchmarks)
      .where(eq(skillBenchmarks.roleName, roleName));

    const result = await Promise.all(
      benchmarks.map(async (benchmark: SkillBenchmark) => {
        const skill = await this.getSkillById(benchmark.skillId);
        return { ...benchmark, skill: skill! };
      })
    );

    return result.filter((r: SkillBenchmark & { skill: Skill | null }) => r.skill) as (SkillBenchmark & { skill: Skill })[];
  }

  async compareUserToBenchmarks(
    userId: string,
    roleName: string
  ): Promise<{
    roleName: string;
    overallMatch: number;
    skillMatches: {
      skillName: string;
      userScore: number;
      minimumScore: number;
      targetScore: number;
      meetsMinimum: boolean;
      meetsTarget: boolean;
      gap: number;
    }[];
  }> {
    const userScores = await this.getUserSkillScores(userId);
    const benchmarks = await this.getBenchmarksForRole(roleName);

    const skillMatches = benchmarks.map((benchmark) => {
      const userScore = userScores.find((s) => s.skillId === benchmark.skillId);
      const score = userScore?.confidenceScore || 0;

      return {
        skillName: benchmark.skill.skillName,
        userScore: score,
        minimumScore: benchmark.minimumScore,
        targetScore: benchmark.targetScore,
        meetsMinimum: score >= benchmark.minimumScore,
        meetsTarget: score >= benchmark.targetScore,
        gap: benchmark.targetScore - score,
      };
    });

    const requiredBenchmarks = benchmarks.filter((b: SkillBenchmark & { skill: Skill }) => b.isRequired);
    const meetsRequired = skillMatches
      .filter((m) => requiredBenchmarks.some((b: SkillBenchmark & { skill: Skill }) => b.skill.skillName === m.skillName))
      .every((m) => m.meetsMinimum);

    const totalWeight = benchmarks.reduce((sum, b) => sum + (b.weight || 1), 0);
    const weightedScore = benchmarks.reduce((sum, b) => {
      const userScore = userScores.find((s) => s.skillId === b.skillId);
      const normalizedScore = Math.min((userScore?.confidenceScore || 0) / b.targetScore, 1);
      return sum + normalizedScore * (b.weight || 1);
    }, 0);

    const overallMatch = totalWeight > 0 ? (weightedScore / totalWeight) * 100 : 0;

    return {
      roleName,
      overallMatch: Math.round(overallMatch),
      skillMatches,
    };
  }

  async getTalentSkillScoresForEmployer(profileId: string): Promise<{
    id: number;
    skillId: string;
    skillName: string;
    skillCategory: string;
    overallScore: number;
    confidenceLevel: string;
    scenarioScore: number | null;
    evidenceScore: number | null;
    selfReportScore: number | null;
    benchmarkComparison: {
      role: string;
      percentile: number;
      trend: "above" | "below" | "at";
      benchmarkScore: number;
    } | null;
    verifiedAt: string;
    expiresAt: string;
  }[]> {
    const { storage, db } = await import("./storage");
    const { profiles, users } = await import("@shared/schema");
    
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, profileId));
    if (!profile) {
      return [];
    }

    const userScores = await this.getUserSkillScores(profile.userId);
    if (!userScores || userScores.length === 0) {
      return [];
    }

    const enrichedScores = await Promise.all(
      userScores.map(async (score) => {
        const signalBreakdown = score.signalBreakdown as any;
        const confidenceScore = score.confidenceScore;
        
        let confidenceLevel: "high" | "medium" | "low" = "low";
        if (confidenceScore >= 75) {
          confidenceLevel = "high";
        } else if (confidenceScore >= 50) {
          confidenceLevel = "medium";
        }

        const careerDigitalTwin = profile.careerDigitalTwin as any;
        const primaryRole = careerDigitalTwin?.professional_summary?.title || "General";
        
        const benchmarks = await this.getBenchmarksForRole(primaryRole);
        const benchmark = benchmarks.find((b) => b.skillId === score.skillId);
        
        let benchmarkComparison = null;
        if (benchmark) {
          const targetScore = benchmark.targetScore;
          let trend: "above" | "below" | "at" = "at";
          let percentile = 50;
          
          if (confidenceScore > targetScore * 1.1) {
            trend = "above";
            percentile = Math.min(90, 50 + ((confidenceScore - targetScore) / targetScore) * 40);
          } else if (confidenceScore < targetScore * 0.9) {
            trend = "below";
            percentile = Math.max(10, 50 - ((targetScore - confidenceScore) / targetScore) * 40);
          }
          
          benchmarkComparison = {
            role: primaryRole,
            percentile: Math.round(percentile),
            trend,
            benchmarkScore: targetScore,
          };
        }

        const verifiedAt = score.updatedAt || new Date();
        const expiresAt = new Date(verifiedAt);
        expiresAt.setFullYear(expiresAt.getFullYear() + 1);

        return {
          id: score.id,
          skillId: score.skillId,
          skillName: score.skill?.skillName || "Unknown Skill",
          skillCategory: score.skill?.category || "general",
          overallScore: confidenceScore,
          confidenceLevel,
          scenarioScore: signalBreakdown?.scenarioScore || null,
          evidenceScore: signalBreakdown?.evidenceScore || null,
          selfReportScore: signalBreakdown?.selfReportScore || null,
          benchmarkComparison,
          verifiedAt: verifiedAt.toISOString(),
          expiresAt: expiresAt.toISOString(),
        };
      })
    );

    return enrichedScores;
  }
}

export const skillVerificationService = new SkillVerificationService();
