import { db } from "./storage";
import { 
  skills, skillScenarios, skillSignals, skillScores, 
  roles, roleSkills, culturalTraits, roleCulturalFit, userCulturalScores,
  type Skill, type SkillScenario, type SkillSignal, type SkillScore,
  type Role, type RoleSkill, type CulturalTrait, type UserCulturalScore
} from "@shared/schema";
import { eq, and, desc, inArray } from "drizzle-orm";

const SIGNAL_WEIGHTS = {
  scenario: 0.35,
  evidence: 0.25,
  self_report: 0.15,
  behavioral: 0.15,
  market_calibration: 0.10,
};

const EXPERIENCE_SCORE_MAP: Record<string, number> = {
  "0-1": 0.2,
  "1-3": 0.4,
  "3-5": 0.6,
  "5-10": 0.8,
  "10+": 1.0,
};

export interface RoleBasedVerificationSession {
  userId: string;
  roleId: string;
  market: string;
  skillVerifications: SkillVerificationData[];
  culturalAssessment?: CulturalAssessmentData;
}

export interface SkillVerificationData {
  skillId: string;
  signals: {
    scenario?: { score: number; optionId: string; responseTimeMs: number; tradeoffs?: string[] };
    evidence?: { score: number; description: string; url?: string; fileMetadata?: any };
    selfReport?: { score: number; yearsExperience: string; toolsUsed: string[]; projectCount: number; responsibilities?: string[] };
    behavioral?: { score: number; traitId: string; response: number | string[] | string };
    marketCalibration?: { score: number; context: string; regulatoryKnowledge?: string[]; regionalStandards?: string[] };
  };
}

export interface CulturalAssessmentData {
  responses: {
    traitId: string;
    score: number;
    response: number | string[] | string;
  }[];
}

export interface SkillConfidenceResult {
  skillId: string;
  skillName: string;
  confidenceScore: number;
  evidenceCoverage: number;
  riskFlags: string[];
  signalBreakdown: {
    scenarioScore: number;
    scenarioWeight: number;
    evidenceScore: number;
    evidenceWeight: number;
    selfReportScore: number;
    selfReportWeight: number;
    behavioralScore?: number;
    behavioralWeight?: number;
    marketCalibrationScore?: number;
    marketCalibrationWeight?: number;
  };
  roleBenchmark?: {
    meetsMinimum: boolean;
    meetsTarget: boolean;
    relevanceWeight: number;
    isRequired: boolean;
  };
}

export interface RoleVerificationResult {
  roleId: string;
  roleName: string;
  market: string;
  seniority: string;
  overallConfidence: number;
  skillResults: SkillConfidenceResult[];
  culturalFitScore?: number;
  culturalAlignment?: { traitName: string; score: number; idealScore: number; gap: number }[];
  riskIndicators: string[];
  missingSignals: string[];
}

export class RoleBasedVerificationEngine {
  async getAllRoles(market?: string): Promise<Role[]> {
    if (market) {
      return db.select().from(roles).where(and(eq(roles.isActive, true), eq(roles.market, market as any)));
    }
    return db.select().from(roles).where(eq(roles.isActive, true));
  }

  async getRoleById(roleId: string): Promise<Role | null> {
    const [role] = await db.select().from(roles).where(eq(roles.id, roleId));
    return role || null;
  }

  async getRoleSkills(roleId: string): Promise<(RoleSkill & { skill: Skill })[]> {
    const roleSkillRecords = await db
      .select()
      .from(roleSkills)
      .where(eq(roleSkills.roleId, roleId));
    
    if (roleSkillRecords.length === 0) return [];

    const skillIds = roleSkillRecords.map(rs => rs.skillId);
    const skillRecords = await db
      .select()
      .from(skills)
      .where(inArray(skills.id, skillIds));

    return roleSkillRecords.map(rs => ({
      ...rs,
      skill: skillRecords.find(s => s.id === rs.skillId)!
    })).filter(rs => rs.skill);
  }

  async getScenariosForSkillAndRole(skillId: string, roleId?: string, market?: string): Promise<SkillScenario[]> {
    let scenarios = await db
      .select()
      .from(skillScenarios)
      .where(and(eq(skillScenarios.skillId, skillId), eq(skillScenarios.isActive, true)));
    
    if (roleId) {
      const roleSpecific = scenarios.filter(s => s.roleId === roleId);
      if (roleSpecific.length > 0) scenarios = roleSpecific;
    }
    
    if (market) {
      const marketSpecific = scenarios.filter(s => s.market === market || s.market === 'global');
      if (marketSpecific.length > 0) scenarios = marketSpecific;
    }
    
    return scenarios;
  }

  async recordSignal(
    userId: string,
    skillId: string,
    roleId: string | null,
    signalType: "scenario" | "evidence" | "self_report" | "behavioral" | "market_calibration",
    inputData: any,
    score: number,
    confidenceScore?: number,
    metadata?: any
  ): Promise<SkillSignal> {
    const [signal] = await db
      .insert(skillSignals)
      .values({
        userId,
        skillId,
        roleId,
        signalType,
        inputData,
        score,
        confidenceScore,
        metadata,
      })
      .returning();
    return signal;
  }

  calculateScenarioScore(selectedOptionId: string, options: any[]): { score: number; tradeoffs: string[] } {
    const selected = options.find((o: any) => o.id === selectedOptionId);
    return {
      score: selected?.score || 0,
      tradeoffs: selected?.tradeoffs || []
    };
  }

  calculateEvidenceScore(evidenceData: {
    hasEvidence: boolean;
    description?: string;
    url?: string;
    fileMetadata?: any;
  }): { score: number; coverage: number } {
    if (!evidenceData.hasEvidence) return { score: 0, coverage: 0 };
    
    let score = 0.4;
    let coverage = 0.25;
    
    if (evidenceData.description && evidenceData.description.length > 50) {
      score += 0.15;
      coverage += 0.25;
    }
    if (evidenceData.description && evidenceData.description.length > 150) {
      score += 0.15;
      coverage += 0.15;
    }
    if (evidenceData.url) {
      score += 0.15;
      coverage += 0.2;
    }
    if (evidenceData.fileMetadata) {
      score += 0.15;
      coverage += 0.15;
    }
    
    return { score: Math.min(score, 1.0), coverage: Math.min(coverage, 1.0) };
  }

  calculateSelfReportScore(selfReportData: {
    yearsExperience: string;
    toolsUsed: string[];
    projectCount: number;
    responsibilities?: string[];
  }): number {
    const experienceScore = EXPERIENCE_SCORE_MAP[selfReportData.yearsExperience] || 0.3;
    const toolsScore = Math.min(selfReportData.toolsUsed.length / 5, 1.0);
    const projectScore = Math.min(selfReportData.projectCount / 10, 1.0);
    const responsibilityScore = selfReportData.responsibilities ? 
      Math.min(selfReportData.responsibilities.length / 5, 1.0) : 0.5;
    
    return (experienceScore * 0.35) + (toolsScore * 0.25) + (projectScore * 0.2) + (responsibilityScore * 0.2);
  }

  calculateBehavioralScore(response: number | string[] | string, assessmentMethod: string): number {
    if (assessmentMethod === 'likert' && typeof response === 'number') {
      return response / 5;
    }
    if (assessmentMethod === 'ranking' && Array.isArray(response)) {
      return Math.min(response.length / 5, 1.0);
    }
    if (assessmentMethod === 'preference' && typeof response === 'string') {
      return response.length > 20 ? 0.7 : 0.5;
    }
    return 0.5;
  }

  calculateMarketCalibrationScore(data: {
    regulatoryKnowledge?: string[];
    regionalStandards?: string[];
    constraintAwareness?: string;
  }): number {
    let score = 0.3;
    
    if (data.regulatoryKnowledge && data.regulatoryKnowledge.length > 0) {
      score += Math.min(data.regulatoryKnowledge.length * 0.15, 0.35);
    }
    if (data.regionalStandards && data.regionalStandards.length > 0) {
      score += Math.min(data.regionalStandards.length * 0.1, 0.25);
    }
    if (data.constraintAwareness && data.constraintAwareness.length > 30) {
      score += 0.1;
    }
    
    return Math.min(score, 1.0);
  }

  async calculateSkillConfidence(
    skillData: SkillVerificationData,
    roleSkill?: RoleSkill
  ): Promise<SkillConfidenceResult> {
    const skill = await db.select().from(skills).where(eq(skills.id, skillData.skillId));
    if (skill.length === 0) throw new Error("Skill not found");

    const signals = skillData.signals;
    const breakdown: SkillConfidenceResult['signalBreakdown'] = {
      scenarioScore: signals.scenario?.score || 0,
      scenarioWeight: SIGNAL_WEIGHTS.scenario,
      evidenceScore: signals.evidence?.score || 0,
      evidenceWeight: SIGNAL_WEIGHTS.evidence,
      selfReportScore: signals.selfReport?.score || 0,
      selfReportWeight: SIGNAL_WEIGHTS.self_report,
      behavioralScore: signals.behavioral?.score,
      behavioralWeight: signals.behavioral ? SIGNAL_WEIGHTS.behavioral : 0,
      marketCalibrationScore: signals.marketCalibration?.score,
      marketCalibrationWeight: signals.marketCalibration ? SIGNAL_WEIGHTS.market_calibration : 0,
    };

    let totalWeight = 0;
    let weightedSum = 0;
    let signalCount = 0;

    if (signals.scenario) {
      weightedSum += breakdown.scenarioScore * breakdown.scenarioWeight;
      totalWeight += breakdown.scenarioWeight;
      signalCount++;
    }
    if (signals.evidence) {
      weightedSum += breakdown.evidenceScore * breakdown.evidenceWeight;
      totalWeight += breakdown.evidenceWeight;
      signalCount++;
    }
    if (signals.selfReport) {
      weightedSum += breakdown.selfReportScore * breakdown.selfReportWeight;
      totalWeight += breakdown.selfReportWeight;
      signalCount++;
    }
    if (signals.behavioral) {
      weightedSum += (breakdown.behavioralScore || 0) * (breakdown.behavioralWeight || 0);
      totalWeight += breakdown.behavioralWeight || 0;
      signalCount++;
    }
    if (signals.marketCalibration) {
      weightedSum += (breakdown.marketCalibrationScore || 0) * (breakdown.marketCalibrationWeight || 0);
      totalWeight += breakdown.marketCalibrationWeight || 0;
      signalCount++;
    }

    const confidenceScore = totalWeight > 0 ? weightedSum / totalWeight : 0;
    const evidenceCoverage = signalCount / 5;

    const riskFlags: string[] = [];
    if (!signals.scenario) riskFlags.push('Missing scenario assessment');
    if (!signals.evidence) riskFlags.push('No evidence provided');
    if (signals.evidence && breakdown.evidenceScore < 0.5) riskFlags.push('Weak evidence quality');
    if (signals.selfReport && breakdown.selfReportScore < 0.3) riskFlags.push('Limited experience reported');
    if (!signals.marketCalibration) riskFlags.push('Market calibration not completed');

    let roleBenchmark;
    if (roleSkill) {
      roleBenchmark = {
        meetsMinimum: confidenceScore >= (roleSkill.minimumConfidence || 0.6),
        meetsTarget: confidenceScore >= 0.75,
        relevanceWeight: roleSkill.relevanceWeight,
        isRequired: roleSkill.isRequired || false,
      };
      
      if (roleSkill.isRequired && !roleBenchmark.meetsMinimum) {
        riskFlags.push(`Required skill below minimum threshold`);
      }
    }

    return {
      skillId: skillData.skillId,
      skillName: skill[0].skillName,
      confidenceScore: Math.round(confidenceScore * 100) / 100,
      evidenceCoverage: Math.round(evidenceCoverage * 100) / 100,
      riskFlags,
      signalBreakdown: breakdown,
      roleBenchmark,
    };
  }

  async calculateRoleVerification(session: RoleBasedVerificationSession): Promise<RoleVerificationResult> {
    const role = await this.getRoleById(session.roleId);
    if (!role) throw new Error("Role not found");

    const roleSkillRecords = await this.getRoleSkills(session.roleId);
    const skillResults: SkillConfidenceResult[] = [];

    for (const skillVerification of session.skillVerifications) {
      const roleSkill = roleSkillRecords.find(rs => rs.skillId === skillVerification.skillId);
      const result = await this.calculateSkillConfidence(skillVerification, roleSkill);
      skillResults.push(result);
    }

    let weightedSkillScore = 0;
    let totalWeight = 0;
    for (const result of skillResults) {
      const weight = result.roleBenchmark?.relevanceWeight || 1;
      weightedSkillScore += result.confidenceScore * weight;
      totalWeight += weight;
    }
    const overallSkillConfidence = totalWeight > 0 ? weightedSkillScore / totalWeight : 0;

    let culturalFitScore: number | undefined;
    let culturalAlignment: RoleVerificationResult['culturalAlignment'];
    
    if (session.culturalAssessment) {
      const roleCulturalFitRecords = await db
        .select()
        .from(roleCulturalFit)
        .where(eq(roleCulturalFit.roleId, session.roleId));
      
      const traitRecords = await db.select().from(culturalTraits);
      
      culturalAlignment = [];
      let culturalWeightedSum = 0;
      let culturalTotalWeight = 0;

      for (const response of session.culturalAssessment.responses) {
        const trait = traitRecords.find(t => t.id === response.traitId);
        const roleFit = roleCulturalFitRecords.find(rcf => rcf.traitId === response.traitId);
        
        if (trait && roleFit) {
          const normalizedScore = response.score;
          const idealScore = roleFit.idealScore;
          const gap = Math.abs(idealScore - normalizedScore);
          const alignmentScore = 1 - gap;
          
          culturalAlignment.push({
            traitName: trait.traitName,
            score: normalizedScore,
            idealScore,
            gap: Math.round(gap * 100) / 100,
          });
          
          culturalWeightedSum += alignmentScore * roleFit.weight;
          culturalTotalWeight += roleFit.weight;
        }
      }
      
      culturalFitScore = culturalTotalWeight > 0 ? 
        Math.round((culturalWeightedSum / culturalTotalWeight) * 100) / 100 : undefined;
    }

    const overallConfidence = culturalFitScore !== undefined ?
      (overallSkillConfidence * 0.7) + (culturalFitScore * 0.3) :
      overallSkillConfidence;

    const riskIndicators: string[] = [];
    const missingSignals: string[] = [];

    for (const result of skillResults) {
      riskIndicators.push(...result.riskFlags);
    }

    const requiredSkills = roleSkillRecords.filter(rs => rs.isRequired);
    for (const required of requiredSkills) {
      const verified = skillResults.find(sr => sr.skillId === required.skillId);
      if (!verified) {
        missingSignals.push(`Required skill not verified: ${required.skill?.skillName || required.skillId}`);
      }
    }

    if (skillResults.length < roleSkillRecords.length) {
      missingSignals.push(`Only ${skillResults.length} of ${roleSkillRecords.length} role skills verified`);
    }

    return {
      roleId: session.roleId,
      roleName: role.roleName,
      market: role.market,
      seniority: role.seniority,
      overallConfidence: Math.round(overallConfidence * 100) / 100,
      skillResults,
      culturalFitScore,
      culturalAlignment,
      riskIndicators: Array.from(new Set(riskIndicators)),
      missingSignals,
    };
  }

  async saveSkillScore(
    userId: string,
    result: SkillConfidenceResult,
    roleId?: string
  ): Promise<SkillScore> {
    const existing = await db
      .select()
      .from(skillScores)
      .where(and(eq(skillScores.userId, userId), eq(skillScores.skillId, result.skillId)));

    const scoreData = {
      confidenceScore: result.confidenceScore,
      signalBreakdown: result.signalBreakdown,
      evidenceCoverage: result.evidenceCoverage,
      riskFlags: result.riskFlags,
      roleId,
      verificationStatus: result.confidenceScore >= 0.5 ? "verified" as const : "pending" as const,
      lastVerifiedAt: new Date(),
      updatedAt: new Date(),
    };

    if (existing.length > 0) {
      const [updated] = await db
        .update(skillScores)
        .set(scoreData)
        .where(eq(skillScores.id, existing[0].id))
        .returning();
      return updated;
    }

    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 12);

    const [saved] = await db
      .insert(skillScores)
      .values({
        userId,
        skillId: result.skillId,
        ...scoreData,
        expiresAt,
      })
      .returning();
    return saved;
  }

  async saveCulturalScores(userId: string, responses: CulturalAssessmentData['responses']): Promise<void> {
    for (const response of responses) {
      const existing = await db
        .select()
        .from(userCulturalScores)
        .where(and(eq(userCulturalScores.userId, userId), eq(userCulturalScores.traitId, response.traitId)));

      const scoreData = {
        score: response.score,
        responses: [{
          questionId: response.traitId,
          response: response.response as string | number,
          timestamp: new Date().toISOString(),
        }],
        updatedAt: new Date(),
      };

      if (existing.length > 0) {
        await db
          .update(userCulturalScores)
          .set(scoreData)
          .where(eq(userCulturalScores.id, existing[0].id));
      } else {
        await db
          .insert(userCulturalScores)
          .values({
            userId,
            traitId: response.traitId,
            ...scoreData,
          });
      }
    }
  }

  async getCulturalTraits(category?: string): Promise<CulturalTrait[]> {
    if (category) {
      return db
        .select()
        .from(culturalTraits)
        .where(and(eq(culturalTraits.isActive, true), eq(culturalTraits.category, category as any)));
    }
    return db.select().from(culturalTraits).where(eq(culturalTraits.isActive, true));
  }

  async getUserCulturalProfile(userId: string): Promise<UserCulturalScore[]> {
    return db
      .select()
      .from(userCulturalScores)
      .where(eq(userCulturalScores.userId, userId));
  }

  async getRoleCulturalRequirements(roleId: string): Promise<{ trait: CulturalTrait; idealScore: number; weight: number }[]> {
    const requirements = await db
      .select()
      .from(roleCulturalFit)
      .where(eq(roleCulturalFit.roleId, roleId));
    
    const traits = await db.select().from(culturalTraits);
    
    return requirements.map(req => ({
      trait: traits.find(t => t.id === req.traitId)!,
      idealScore: req.idealScore,
      weight: req.weight,
    })).filter(r => r.trait);
  }
}

export const roleBasedVerificationEngine = new RoleBasedVerificationEngine();
