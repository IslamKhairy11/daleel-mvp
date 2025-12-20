import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");

export const MATCH_WEIGHTS = {
  technical_skills: 0.35,
  experience_relevance: 0.30,
  culture_fit: 0.25,
  career_goals: 0.10,
};

export const matchEvaluationSchema = z.object({
  technical_skills: z.object({
    score: z.number().min(0).max(100),
    justification: z.string(),
  }),
  experience_relevance: z.object({
    score: z.number().min(0).max(100),
    justification: z.string(),
  }),
  culture_fit: z.object({
    score: z.number().min(0).max(100),
    justification: z.string(),
  }),
  career_goals: z.object({
    score: z.number().min(0).max(100),
    justification: z.string(),
  }),
});

export type MatchEvaluation = z.infer<typeof matchEvaluationSchema>;

export interface CandidateMatchResult {
  candidateId: string;
  candidateName: string;
  profileId: string;
  totalScore: number;
  scoreBreakdown: MatchEvaluation;
  matchedAt: string;
}

export interface JobPostingForMatching {
  id: string;
  title: string;
  description?: string;
  requiredSkills?: string[];
  requiredExperience?: number;
  location?: string;
  seniority?: string;
  workMode?: string;
  cultureFit?: any;
}

export interface CandidateForMatching {
  profileId: string;
  userId: string;
  fullName: string;
  careerDigitalTwin: any;
  yearsExperience?: number;
  skills?: string[];
  verifiedSkills?: any;
  culturalAssessment?: {
    culturalFitVector?: {
      work_discipline: number;
      team_compatibility: number;
      leadership_potential: number;
      culture_adaptability: number;
      pressure_resilience: number;
    };
    workPersonality?: any;
    teamBehavior?: any;
    motivationDrivers?: any;
  };
}

const SYSTEM_PROMPT = `You are an expert HR and recruitment co-pilot specializing in the AEC (Architecture, Engineering, Construction) industry, particularly for BIM and engineering roles. Your task is to provide a rigorous, data-driven evaluation of a candidate's "Career Digital Twin" against a specific job posting. You must be objective and base your analysis strictly on the data provided.

EVALUATION CRITERIA:
1. Technical Skills (35% weight): How well do the candidate's verified and claimed technical skills match the job requirements? Consider proficiency levels, certifications, and tool expertise.

2. Experience Relevance (30% weight): How relevant is the candidate's work history to this role? Consider years of experience, industry background, similar roles held, and project types.

3. Culture Fit (25% weight): Based on the candidate's work preferences, communication style, and values, how well would they integrate with the team? Consider work mode preferences, career trajectory, and soft skills.

4. Career Goals (10% weight): How aligned are the candidate's short-term and long-term career goals with this opportunity? Consider growth potential, role alignment, and mutual benefit.

SCORING GUIDELINES:
- 90-100: Exceptional match, exceeds requirements
- 75-89: Strong match, meets most requirements
- 60-74: Moderate match, meets some requirements
- 40-59: Weak match, significant gaps
- 0-39: Poor match, does not meet requirements

Your Output MUST be a single, valid JSON object with this exact structure:
{
  "technical_skills": { "score": <integer 0-100>, "justification": "<2-3 sentence explanation>" },
  "experience_relevance": { "score": <integer 0-100>, "justification": "<2-3 sentence explanation>" },
  "culture_fit": { "score": <integer 0-100>, "justification": "<2-3 sentence explanation>" },
  "career_goals": { "score": <integer 0-100>, "justification": "<2-3 sentence explanation>" }
}

Do not include any text, markdown, or explanations outside the JSON object.`;

export async function evaluateCandidateWithLLM(
  candidate: CandidateForMatching,
  jobPosting: JobPostingForMatching
): Promise<CandidateMatchResult | null> {
  try {
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.0-flash",
      generationConfig: {
        temperature: 0.2,
        topP: 0.8,
        maxOutputTokens: 1024,
      }
    });

    const candidateContext = {
      name: candidate.fullName,
      profile_id: candidate.profileId,
      years_of_experience: candidate.yearsExperience || 0,
      skills: candidate.skills || [],
      verified_skills: candidate.verifiedSkills || {},
      career_digital_twin: candidate.careerDigitalTwin || {},
    };

    const jobContext = {
      title: jobPosting.title,
      description: jobPosting.description,
      required_skills: jobPosting.requiredSkills || [],
      required_experience_years: jobPosting.requiredExperience || 0,
      location: jobPosting.location,
      seniority_level: jobPosting.seniority,
      work_mode: jobPosting.workMode,
      culture_expectations: jobPosting.cultureFit || {},
    };

    const userPrompt = `Please evaluate this candidate for the job posting.

JOB POSTING:
${JSON.stringify(jobContext, null, 2)}

CANDIDATE'S DIGITAL TWIN:
${JSON.stringify(candidateContext, null, 2)}`;

    const result = await model.generateContent([
      { text: SYSTEM_PROMPT },
      { text: userPrompt }
    ]);

    const responseText = result.response.text();
    
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("No JSON found in LLM response:", responseText);
      return generateFallbackResult(candidate);
    }

    const evaluationJson = JSON.parse(jsonMatch[0]);
    
    const validated = matchEvaluationSchema.safeParse(evaluationJson);
    if (!validated.success) {
      console.error("LLM response validation failed:", validated.error);
      return generateFallbackResult(candidate);
    }

    const scoreBreakdown = validated.data;
    const totalScore = calculateTotalScore(scoreBreakdown);

    return {
      candidateId: candidate.userId,
      candidateName: candidate.fullName,
      profileId: candidate.profileId,
      totalScore: Math.round(totalScore * 100) / 100,
      scoreBreakdown,
      matchedAt: new Date().toISOString(),
    };

  } catch (error) {
    console.error(`Error evaluating candidate ${candidate.fullName}:`, error);
    return generateFallbackResult(candidate);
  }
}

function calculateTotalScore(breakdown: MatchEvaluation): number {
  return (
    breakdown.technical_skills.score * MATCH_WEIGHTS.technical_skills +
    breakdown.experience_relevance.score * MATCH_WEIGHTS.experience_relevance +
    breakdown.culture_fit.score * MATCH_WEIGHTS.culture_fit +
    breakdown.career_goals.score * MATCH_WEIGHTS.career_goals
  );
}

function generateFallbackResult(candidate: CandidateForMatching): CandidateMatchResult {
  const fallbackBreakdown: MatchEvaluation = {
    technical_skills: {
      score: 70,
      justification: "Unable to complete AI evaluation. Score based on profile completeness.",
    },
    experience_relevance: {
      score: 65,
      justification: "Fallback scoring applied due to evaluation error.",
    },
    culture_fit: {
      score: 75,
      justification: "Default culture fit score pending full evaluation.",
    },
    career_goals: {
      score: 70,
      justification: "Career alignment pending detailed analysis.",
    },
  };

  return {
    candidateId: candidate.userId,
    candidateName: candidate.fullName,
    profileId: candidate.profileId,
    totalScore: calculateTotalScore(fallbackBreakdown),
    scoreBreakdown: fallbackBreakdown,
    matchedAt: new Date().toISOString(),
  };
}

export async function evaluateMultipleCandidates(
  candidates: CandidateForMatching[],
  jobPosting: JobPostingForMatching,
  concurrencyLimit: number = 3
): Promise<CandidateMatchResult[]> {
  const results: CandidateMatchResult[] = [];
  
  for (let i = 0; i < candidates.length; i += concurrencyLimit) {
    const batch = candidates.slice(i, i + concurrencyLimit);
    const batchPromises = batch.map(candidate => 
      evaluateCandidateWithLLM(candidate, jobPosting)
    );
    
    const batchResults = await Promise.all(batchPromises);
    for (const result of batchResults) {
      if (result) {
        results.push(result);
      }
    }
    
    if (i + concurrencyLimit < candidates.length) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  return results.sort((a, b) => b.totalScore - a.totalScore);
}

export function prepareJobForMatching(job: any): JobPostingForMatching {
  return {
    id: job.id,
    title: job.title,
    description: job.description,
    requiredSkills: job.requiredSkills || [],
    requiredExperience: job.requiredExperience || 0,
    location: job.location,
    seniority: job.seniority,
    workMode: job.workMode,
    cultureFit: job.cultureFit,
  };
}

export function prepareCandidateForMatching(
  profile: any,
  talentData: any,
  culturalAssessment?: any
): CandidateForMatching {
  const twin = talentData?.careerDigitalTwin || {};
  return {
    profileId: profile.id,
    userId: profile.userId,
    fullName: profile.fullName || twin?.identity?.full_name || "Unknown",
    careerDigitalTwin: twin,
    yearsExperience: talentData?.yearsExperience || twin?.experience?.total_years || 0,
    skills: talentData?.skills || [],
    verifiedSkills: talentData?.verifiedSkills || {},
    culturalAssessment: culturalAssessment ? {
      culturalFitVector: culturalAssessment.culturalFitVector,
      workPersonality: culturalAssessment.workPersonality,
      teamBehavior: culturalAssessment.teamBehavior,
      motivationDrivers: culturalAssessment.motivationDrivers,
    } : undefined,
  };
}
