import { db } from "./storage";
import { 
  cdtProfiles, cdtSkillSignals, edtProfiles, edtRoleRealities, 
  matchResultsV2, InsertMatchResultV2 
} from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";

export interface MatchWeights {
  skillWeight: number;
  experienceWeight: number;
  cultureWeight: number;
  constraintWeight: number;
}

const DEFAULT_WEIGHTS: MatchWeights = {
  skillWeight: 0.40,
  experienceWeight: 0.25,
  cultureWeight: 0.20,
  constraintWeight: 0.15
};

interface SkillBreakdownItem {
  skill: string;
  required: boolean;
  talentLevel: number;
  requiredLevel: number;
  gap: number;
}

interface MatchCalculation {
  overallScore: number;
  matchTier: "excellent" | "strong" | "good" | "fair" | "weak";
  skillMatchScore: number;
  experienceMatchScore: number;
  cultureMatchScore: number;
  constraintMatchScore: number;
  skillBreakdown: SkillBreakdownItem[];
  riskFactors: string[];
  dealbreakers: string[];
  strengthSignals: string[];
}

const LEVEL_SCORES: Record<string, number> = {
  beginner: 0.25,
  intermediate: 0.50,
  advanced: 0.75,
  expert: 1.0
};

function getMatchTier(score: number): "excellent" | "strong" | "good" | "fair" | "weak" {
  if (score >= 0.85) return "excellent";
  if (score >= 0.70) return "strong";
  if (score >= 0.55) return "good";
  if (score >= 0.40) return "fair";
  return "weak";
}

export async function calculateMatch(
  cdtProfileId: string,
  edtRoleRealityId: string,
  weights: MatchWeights = DEFAULT_WEIGHTS
): Promise<MatchCalculation> {
  const [cdtProfile] = await db
    .select()
    .from(cdtProfiles)
    .where(eq(cdtProfiles.id, cdtProfileId))
    .limit(1);

  const [roleReality] = await db
    .select()
    .from(edtRoleRealities)
    .where(eq(edtRoleRealities.id, edtRoleRealityId))
    .limit(1);

  if (!cdtProfile || !roleReality) {
    throw new Error("Profile or role reality not found");
  }

  const cdtSignals = await db
    .select()
    .from(cdtSkillSignals)
    .where(eq(cdtSkillSignals.cdtProfileId, cdtProfileId));

  const skillScoreMap = new Map<string, number>();
  cdtSignals.forEach(signal => {
    const currentScore = skillScoreMap.get(signal.skillName.toLowerCase()) || 0;
    const newScore = signal.rawScore || 0;
    if (newScore > currentScore) {
      skillScoreMap.set(signal.skillName.toLowerCase(), newScore);
    }
  });

  const skillRequirements = (roleReality.skillRequirements || []) as {
    skill: string;
    priority: "must_have" | "nice_to_have" | "bonus";
    minimumLevel: string;
    context: string;
  }[];

  const skillBreakdown: SkillBreakdownItem[] = [];
  const riskFactors: string[] = [];
  const dealbreakers: string[] = [];
  const strengthSignals: string[] = [];

  let totalSkillScore = 0;
  let skillCount = 0;

  for (const req of skillRequirements) {
    const skillName = req.skill.toLowerCase();
    const talentLevel = skillScoreMap.get(skillName) || 0;
    const requiredLevel = LEVEL_SCORES[req.minimumLevel] || 0.5;
    const gap = talentLevel - requiredLevel;

    skillBreakdown.push({
      skill: req.skill,
      required: req.priority === "must_have",
      talentLevel,
      requiredLevel,
      gap
    });

    if (req.priority === "must_have") {
      if (gap < -0.3) {
        dealbreakers.push(`Significant gap in ${req.skill} (required: ${req.minimumLevel}, current: ${Math.round(talentLevel * 100)}%)`);
      } else if (gap < 0) {
        riskFactors.push(`Minor gap in ${req.skill}`);
      } else if (gap > 0.2) {
        strengthSignals.push(`Exceeds requirements for ${req.skill}`);
      }
      
      const skillScore = Math.min(1, Math.max(0, (talentLevel / requiredLevel)));
      totalSkillScore += skillScore;
      skillCount++;
    } else if (req.priority === "nice_to_have" && talentLevel > 0) {
      if (gap >= 0) {
        strengthSignals.push(`Has nice-to-have skill: ${req.skill}`);
      }
      totalSkillScore += Math.min(1, talentLevel / requiredLevel) * 0.5;
      skillCount += 0.5;
    }
  }

  const skillMatchScore = skillCount > 0 ? totalSkillScore / skillCount : 0.5;

  const talentYears = cdtProfile.totalExperienceYears || 0;
  const seniorityYearsMap: Record<string, number> = {
    entry: 0, junior: 1, mid: 3, senior: 5, lead: 7, principal: 10, executive: 12
  };
  const requiredYears = seniorityYearsMap[roleReality.seniorityLevel] || 3;
  
  let experienceMatchScore = Math.min(1, talentYears / Math.max(1, requiredYears));
  
  if (talentYears >= requiredYears + 3) {
    experienceMatchScore = 1.0;
    strengthSignals.push("Experienced beyond role requirements");
  } else if (talentYears < requiredYears - 2) {
    riskFactors.push("Less experience than typical for this seniority");
    experienceMatchScore = Math.max(0.3, experienceMatchScore);
  }

  const talentWorkStyle = cdtProfile.workStyleProfile as any || {};
  const roleWorkStyle = (await db
    .select()
    .from(edtProfiles)
    .where(eq(edtProfiles.id, roleReality.edtProfileId))
    .limit(1))?.[0]?.cultureProfile as any || {};

  let cultureMatchScore = 0.6;
  let cultureFactors = 0;

  if (talentWorkStyle.workPace && roleWorkStyle.workStyle) {
    const paceMatch = (talentWorkStyle.workPace === "fast" && roleWorkStyle.workStyle === "fast_paced") ||
                      (talentWorkStyle.workPace === "flexible" && roleWorkStyle.workStyle === "flexible") ||
                      (talentWorkStyle.workPace === "measured" && roleWorkStyle.workStyle === "structured");
    cultureMatchScore += paceMatch ? 0.15 : -0.05;
    cultureFactors++;
  }

  if (talentWorkStyle.collaborationStyle && roleWorkStyle.workStyle) {
    const collabMatch = (talentWorkStyle.collaborationStyle === "team_oriented" && roleWorkStyle.workStyle === "collaborative");
    cultureMatchScore += collabMatch ? 0.1 : 0;
    cultureFactors++;
  }

  if (cultureFactors > 0) {
    cultureMatchScore = Math.min(1, Math.max(0, cultureMatchScore));
  }

  const talentConstraints = cdtProfile.constraints as any || {};
  let constraintMatchScore = 1.0;

  if (talentConstraints.workModePreference && roleReality.workMode) {
    const workModeMatch = talentConstraints.workModePreference === "flexible" ||
                          talentConstraints.workModePreference === roleReality.workMode;
    if (!workModeMatch) {
      constraintMatchScore -= 0.3;
      riskFactors.push(`Work mode mismatch: wants ${talentConstraints.workModePreference}, role is ${roleReality.workMode}`);
    }
  }

  if (talentConstraints.travelWillingness && roleReality.travelRequired) {
    const travelLevels = ["none", "occasional", "frequent", "extensive"];
    const talentTravelIdx = travelLevels.indexOf(talentConstraints.travelWillingness);
    const requiredTravelIdx = travelLevels.indexOf(roleReality.travelRequired);
    
    if (requiredTravelIdx > talentTravelIdx) {
      constraintMatchScore -= 0.2;
      riskFactors.push("Travel requirements may exceed preferences");
    }
  }

  const compensation = roleReality.compensationRange as any;
  const salaryExpectation = talentConstraints.salaryExpectation;
  if (compensation && salaryExpectation) {
    if (salaryExpectation.min > compensation.max) {
      constraintMatchScore -= 0.4;
      dealbreakers.push("Salary expectations exceed budget");
    } else if (salaryExpectation.min > compensation.max * 0.9) {
      riskFactors.push("Salary expectations at top of range");
    }
  }

  constraintMatchScore = Math.max(0, constraintMatchScore);

  const overallScore = 
    (skillMatchScore * weights.skillWeight) +
    (experienceMatchScore * weights.experienceWeight) +
    (cultureMatchScore * weights.cultureWeight) +
    (constraintMatchScore * weights.constraintWeight);

  const finalScore = dealbreakers.length > 0 ? Math.min(overallScore, 0.4) : overallScore;

  return {
    overallScore: Math.round(finalScore * 100) / 100,
    matchTier: getMatchTier(finalScore),
    skillMatchScore: Math.round(skillMatchScore * 100) / 100,
    experienceMatchScore: Math.round(experienceMatchScore * 100) / 100,
    cultureMatchScore: Math.round(cultureMatchScore * 100) / 100,
    constraintMatchScore: Math.round(constraintMatchScore * 100) / 100,
    skillBreakdown,
    riskFactors,
    dealbreakers,
    strengthSignals
  };
}

export async function saveMatchResult(
  cdtProfileId: string,
  edtRoleRealityId: string,
  calculation: MatchCalculation,
  weights: MatchWeights = DEFAULT_WEIGHTS
): Promise<string> {
  const [result] = await db
    .insert(matchResultsV2)
    .values({
      cdtProfileId,
      edtRoleRealityId,
      overallMatchScore: calculation.overallScore,
      matchTier: calculation.matchTier,
      skillMatchScore: calculation.skillMatchScore,
      experienceMatchScore: calculation.experienceMatchScore,
      cultureMatchScore: calculation.cultureMatchScore,
      constraintMatchScore: calculation.constraintMatchScore,
      skillBreakdown: calculation.skillBreakdown,
      riskFactors: calculation.riskFactors,
      dealbreakers: calculation.dealbreakers,
      strengthSignals: calculation.strengthSignals,
      weightConfig: weights,
      status: "calculated"
    })
    .returning();

  return result.id;
}

export async function runMatchingForRole(
  edtRoleRealityId: string,
  weights: MatchWeights = DEFAULT_WEIGHTS
): Promise<{ matchId: string; cdtProfileId: string; score: number; tier: string }[]> {
  const allCdtProfiles = await db.select().from(cdtProfiles);
  
  const results: { matchId: string; cdtProfileId: string; score: number; tier: string }[] = [];

  for (const cdtProfile of allCdtProfiles) {
    try {
      const calculation = await calculateMatch(cdtProfile.id, edtRoleRealityId, weights);
      const matchId = await saveMatchResult(cdtProfile.id, edtRoleRealityId, calculation, weights);
      
      results.push({
        matchId,
        cdtProfileId: cdtProfile.id,
        score: calculation.overallScore,
        tier: calculation.matchTier
      });
    } catch (error) {
      console.error(`Failed to match profile ${cdtProfile.id}:`, error);
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
