import type { Campaign } from "@shared/schema";

interface ParsedCv {
  fullName?: string;
  graduationYear?: number;
  university?: string;
  discipline?: string;
  generalGrade?: string;
  lastEmployer?: string;
  lastPosition?: string;
  yearsExperience?: number;
  skills?: string[];
  certifications?: string[];
  projectHistory?: Array<{ name?: string; role?: string; year?: number; tools?: string[] }>;
}

interface ConfirmedData {
  fullName?: string;
  graduationYear?: number;
  university?: string;
  discipline?: string;
  generalGrade?: string;
  lastEmployer?: string;
  lastPosition?: string;
}

interface IntakeResponses {
  yearsExperience?: number;
  currentRole?: string;
  toolsUsed?: string[];
  projectTypes?: string[];
  scenarioAnswer?: string;
}

interface Layer1Scores {
  overall: number;
  cvConsistency: number;
  roleRelevance: number;
  experienceAlignment: number;
  skillConfidence: string;
  flags: string[];
}

export function computeLayer1Scores(
  parsedCv: ParsedCv,
  confirmedData: ConfirmedData,
  intakeResponses: IntakeResponses,
  campaign: Campaign
): Layer1Scores {
  const flags: string[] = [];

  const cvConsistency = computeCvConsistency(parsedCv, confirmedData, intakeResponses, flags);
  const roleRelevance = computeRoleRelevance(parsedCv, intakeResponses, campaign, flags);
  const experienceAlignment = computeExperienceAlignment(parsedCv, intakeResponses, campaign, flags);

  const overall = Math.round((cvConsistency * 0.3 + roleRelevance * 0.4 + experienceAlignment * 0.3) * 100) / 100;

  let skillConfidence: string;
  if (overall >= 0.75) skillConfidence = "High";
  else if (overall >= 0.5) skillConfidence = "Medium";
  else skillConfidence = "Low";

  return { overall, cvConsistency, roleRelevance, experienceAlignment, skillConfidence, flags };
}

function computeCvConsistency(
  parsedCv: ParsedCv,
  confirmedData: ConfirmedData,
  intakeResponses: IntakeResponses,
  flags: string[]
): number {
  let score = 0.5;
  let checks = 0;
  let matches = 0;

  if (parsedCv.yearsExperience && intakeResponses.yearsExperience) {
    checks++;
    const diff = Math.abs(parsedCv.yearsExperience - intakeResponses.yearsExperience);
    if (diff <= 1) matches++;
    else if (diff <= 3) matches += 0.5;
    else flags.push("Experience claim differs significantly from CV history");
  }

  if (parsedCv.lastPosition && intakeResponses.currentRole) {
    checks++;
    const cvRole = parsedCv.lastPosition.toLowerCase();
    const claimedRole = intakeResponses.currentRole.toLowerCase();
    if (cvRole.includes(claimedRole) || claimedRole.includes(cvRole)) {
      matches++;
    } else {
      matches += 0.3;
    }
  }

  if (parsedCv.fullName && confirmedData.fullName) {
    checks++;
    if (parsedCv.fullName.toLowerCase().trim() === confirmedData.fullName.toLowerCase().trim()) {
      matches++;
    } else {
      matches += 0.7;
    }
  }

  if (parsedCv.lastPosition) {
    const seniorTitles = ["director", "head", "vp", "vice president", "chief", "principal"];
    const hasInflatedTitle = seniorTitles.some(t => parsedCv.lastPosition!.toLowerCase().includes(t));
    if (hasInflatedTitle && parsedCv.yearsExperience && parsedCv.yearsExperience < 8) {
      flags.push("Senior title with relatively low experience - verify");
    }
  }

  if (checks > 0) {
    score = matches / checks;
  }

  return Math.round(score * 100) / 100;
}

function computeRoleRelevance(
  parsedCv: ParsedCv,
  intakeResponses: IntakeResponses,
  campaign: Campaign,
  flags: string[]
): number {
  let score = 0.3;
  let points = 0;
  let maxPoints = 0;

  const disciplineMap: Record<string, string[]> = {
    mep: ["mep", "mechanical", "electrical", "plumbing", "hvac"],
    bim: ["bim", "revit", "coordination", "modeling"],
    civil: ["civil", "infrastructure", "roads", "drainage"],
    architectural: ["architect", "architectural", "design"],
    structural: ["structural", "structure"],
    electrical: ["electrical", "power", "lighting"],
    mechanical: ["mechanical", "hvac", "piping"],
    plumbing: ["plumbing", "drainage", "sanitary"],
    fire_protection: ["fire", "fire protection", "firefighting"],
    sustainability: ["sustainability", "leed", "green", "energy"],
    project_management: ["project management", "pm", "planning", "scheduling"],
  };

  const campaignKeywords = disciplineMap[campaign.discipline] || [campaign.discipline];

  if (parsedCv.discipline) {
    maxPoints += 3;
    const cvDisc = parsedCv.discipline.toLowerCase();
    if (campaignKeywords.some(k => cvDisc.includes(k))) {
      points += 3;
    } else {
      points += 0.5;
      flags.push(`CV discipline (${parsedCv.discipline}) may not match campaign discipline (${campaign.discipline})`);
    }
  }

  if (intakeResponses.toolsUsed && campaign.requiredTools) {
    maxPoints += 3;
    const requiredLower = campaign.requiredTools.map(t => t.toLowerCase());
    const usedLower = intakeResponses.toolsUsed.map(t => t.toLowerCase());
    const overlap = requiredLower.filter(t => usedLower.some(u => u.includes(t) || t.includes(u)));
    points += (overlap.length / requiredLower.length) * 3;
  }

  if (parsedCv.skills) {
    maxPoints += 2;
    const skillsLower = parsedCv.skills.map(s => s.toLowerCase());
    const relevantCount = skillsLower.filter(s => campaignKeywords.some(k => s.includes(k))).length;
    points += Math.min(relevantCount / 3, 1) * 2;
  }

  if (intakeResponses.projectTypes && campaign.projectTypes) {
    maxPoints += 2;
    const requiredTypes = campaign.projectTypes.map(t => t.toLowerCase());
    const candidateTypes = intakeResponses.projectTypes.map(t => t.toLowerCase());
    const overlap = requiredTypes.filter(t => candidateTypes.some(c => c.includes(t) || t.includes(c)));
    points += (overlap.length / requiredTypes.length) * 2;
  }

  if (maxPoints > 0) {
    score = points / maxPoints;
  }

  return Math.round(score * 100) / 100;
}

function computeExperienceAlignment(
  parsedCv: ParsedCv,
  intakeResponses: IntakeResponses,
  campaign: Campaign,
  flags: string[]
): number {
  const candidateExp = intakeResponses.yearsExperience || parsedCv.yearsExperience || 0;

  if (!campaign.experienceMin && !campaign.experienceMax) {
    return candidateExp > 0 ? 0.7 : 0.3;
  }

  const min = campaign.experienceMin || 0;
  const max = campaign.experienceMax || 30;

  if (candidateExp >= min && candidateExp <= max) {
    return 1.0;
  }

  if (candidateExp < min) {
    const deficit = min - candidateExp;
    if (deficit <= 1) return 0.7;
    if (deficit <= 3) {
      flags.push(`Candidate has ${candidateExp} years but role requires ${min}+`);
      return 0.4;
    }
    flags.push(`Significant experience gap: ${candidateExp} years vs ${min}+ required`);
    return 0.2;
  }

  if (candidateExp > max + 5) {
    flags.push("Candidate may be overqualified for this role");
    return 0.6;
  }

  return 0.8;
}
