import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");
const AI_LAYER_PORT = parseInt(process.env.AI_LAYER_PORT || '8001');
const USE_DETERMINISTIC_SCORING = process.env.USE_DETERMINISTIC_SCORING !== 'false';

export const DETERMINISTIC_WEIGHTS = {
  skills: 0.40,
  experience: 0.30,
  culture: 0.20,
  constraints: 0.10,
};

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

export function calculateNodeJSDeterministicScore(
  talent: TalentProfileForAI | any,
  job: JobProfileForAI | any,
  verifiedSkillScores?: { skillName: string; overallScore: number; confidenceLevel: string }[]
): DeterministicMatchResult {
  const talentSkills = talent.skills?.technical_skills || talent.skills || [];
  const talentSoftware = talent.skills?.software_proficiency || [];
  const jobSkills = job.required_skills?.technical_skills || job.requiredSkills || [];
  const jobSoftware = job.required_skills?.software_proficiency || [];
  
  const allTalentSkills = [...(Array.isArray(talentSkills) ? talentSkills : []), ...(Array.isArray(talentSoftware) ? talentSoftware : [])].map(s => String(s).toLowerCase());
  const allJobSkills = [...(Array.isArray(jobSkills) ? jobSkills : []), ...(Array.isArray(jobSoftware) ? jobSoftware : [])].map(s => String(s).toLowerCase());
  
  let skillsMatched = 0;
  let verifiedSkillsBoost = 0;
  let verifiedMatchCount = 0;
  
  for (const skill of allJobSkills) {
    if (allTalentSkills.some(ts => ts.includes(skill) || skill.includes(ts))) {
      skillsMatched++;
      
      if (verifiedSkillScores && verifiedSkillScores.length > 0) {
        const verifiedSkill = verifiedSkillScores.find(vs => 
          vs.skillName.toLowerCase().includes(skill) || skill.includes(vs.skillName.toLowerCase())
        );
        if (verifiedSkill) {
          verifiedMatchCount++;
          const confidenceMultiplier = verifiedSkill.confidenceLevel === 'high' ? 1.2 : 
                                        verifiedSkill.confidenceLevel === 'medium' ? 1.1 : 1.0;
          verifiedSkillsBoost += (verifiedSkill.overallScore / 100) * confidenceMultiplier * 0.15;
        }
      }
    }
  }
  
  let skillsScore = allJobSkills.length > 0 ? (skillsMatched / allJobSkills.length) * 100 : 50;
  
  if (verifiedMatchCount > 0) {
    const avgBoost = (verifiedSkillsBoost / verifiedMatchCount) * 100;
    skillsScore = Math.min(100, skillsScore + avgBoost);
  }
  
  const talentYears = talent.experience?.years_experience || talent.yearsExperience || 0;
  const jobYears = job.required_experience?.years_experience || job.requiredExperience || 0;
  let experienceScore = 100;
  if (jobYears > 0) {
    if (talentYears >= jobYears) {
      experienceScore = 100;
    } else if (talentYears >= jobYears * 0.7) {
      experienceScore = 75;
    } else if (talentYears >= jobYears * 0.5) {
      experienceScore = 50;
    } else {
      experienceScore = 25;
    }
  }
  
  const cultureScore = 70;
  
  let constraintsScore = 100;
  const talentLocation = (talent.location || '').toLowerCase();
  const jobLocation = (job.location || '').toLowerCase();
  if (jobLocation && talentLocation && !talentLocation.includes(jobLocation) && !jobLocation.includes(talentLocation)) {
    if (!job.remote_allowed) {
      constraintsScore -= 30;
    }
  }
  
  const totalScore = 
    skillsScore * DETERMINISTIC_WEIGHTS.skills +
    experienceScore * DETERMINISTIC_WEIGHTS.experience +
    cultureScore * DETERMINISTIC_WEIGHTS.culture +
    constraintsScore * DETERMINISTIC_WEIGHTS.constraints;
  
  const matchReasons: string[] = [];
  if (skillsScore >= 70) matchReasons.push(`Strong skills match (${skillsMatched}/${allJobSkills.length} skills)`);
  if (verifiedMatchCount > 0) matchReasons.push(`${verifiedMatchCount} verified skill${verifiedMatchCount > 1 ? 's' : ''} confirmed`);
  if (experienceScore >= 75) matchReasons.push(`Good experience level (${talentYears} years)`);
  if (cultureScore >= 70) matchReasons.push('Cultural assessment pending');
  
  const verifiedNote = verifiedMatchCount > 0 ? ` (${verifiedMatchCount} verified)` : '';
  
  return {
    talent_id: talent.id || talent.profileId || '',
    job_id: job.id || '',
    score: {
      skills_score: Math.round(skillsScore),
      experience_score: Math.round(experienceScore),
      culture_score: Math.round(cultureScore),
      constraints_score: Math.round(constraintsScore),
      total_score: Math.round(totalScore),
    },
    match_reasons: matchReasons.length > 0 ? matchReasons : ['Fallback scoring applied'],
    explanation_data: {
      success: true,
      explanation: `Deterministic scoring: Skills ${Math.round(skillsScore)}%${verifiedNote}, Experience ${Math.round(experienceScore)}%, Culture ${cultureScore}%`,
      top_strengths: matchReasons,
      potential_gaps: skillsScore < 50 ? ['Skills gap detected'] : [],
      fallback_used: true,
      verified_skills_count: verifiedMatchCount,
    },
  };
}

interface DeterministicMatchScore {
  skills_score: number;
  experience_score: number;
  culture_score: number;
  constraints_score: number;
  total_score: number;
}

interface DeterministicMatchResult {
  talent_id: string;
  job_id: string;
  score: DeterministicMatchScore;
  match_reasons: string[];
  explanation_data?: {
    success: boolean;
    explanation: string;
    top_strengths: string[];
    potential_gaps: string[];
    fallback_used: boolean;
    verified_skills_count?: number;
  };
}

interface TalentProfileForAI {
  id: string;
  full_name: string;
  email: string;
  skills: {
    technical_skills: string[];
    software_proficiency: string[];
    certifications: string[];
  };
  experience: {
    years_experience: number;
    disciplines: string[];
    project_types: string[];
    seniority_level: string;
  };
  culture: {
    work_style: string;
    values: string[];
    preferences: string[];
    archetype: string;
  };
  location: string;
  salary_expectation_min?: number;
  salary_expectation_max?: number;
}

interface JobProfileForAI {
  id: string;
  title: string;
  company: string;
  required_skills: {
    technical_skills: string[];
    software_proficiency: string[];
    certifications: string[];
  };
  required_experience: {
    years_experience: number;
    disciplines: string[];
    project_types: string[];
    seniority_level: string;
  };
  cultural_fit: {
    work_style: string;
    values: string[];
    preferences: string[];
    archetype: string;
  };
  location: string;
  salary_min?: number;
  salary_max?: number;
  remote_allowed: boolean;
}

class DeterministicMatchingService {
  private process: ChildProcess | null = null;
  private isRunning: boolean = false;
  private startupPromise: Promise<boolean> | null = null;
  private baseUrl: string;
  private lastError: string | null = null;

  constructor() {
    this.baseUrl = `http://127.0.0.1:${AI_LAYER_PORT}`;
  }

  async start(): Promise<boolean> {
    if (this.isRunning) {
      return true;
    }

    if (this.startupPromise) {
      return this.startupPromise;
    }

    this.startupPromise = this._startProcess();
    const result = await this.startupPromise;
    this.startupPromise = null;
    return result;
  }

  private async _startProcess(): Promise<boolean> {
    return new Promise((resolve) => {
      console.log('[DeterministicMatching] Starting Python AI layer...');

      const env = {
        ...process.env,
        AI_LAYER_PORT: AI_LAYER_PORT.toString(),
        PYTHONUNBUFFERED: '1',
      };

      this.process = spawn('python3', ['-m', 'uvicorn', 'ai_layer.api:app', '--host', '0.0.0.0', '--port', AI_LAYER_PORT.toString()], {
        cwd: process.cwd(),
        env,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let startupOutput = '';

      this.process.stdout?.on('data', (data) => {
        startupOutput += data.toString();
        if (startupOutput.includes('Application startup complete') || startupOutput.includes('Uvicorn running')) {
          console.log('[DeterministicMatching] Python AI layer started');
          this.isRunning = true;
          resolve(true);
        }
      });

      this.process.stderr?.on('data', (data) => {
        startupOutput += data.toString();
        if (startupOutput.includes('Application startup complete') || startupOutput.includes('Uvicorn running')) {
          console.log('[DeterministicMatching] Python AI layer started');
          this.isRunning = true;
          resolve(true);
        }
      });

      this.process.on('error', (err) => {
        console.error('[DeterministicMatching] Failed to start:', err.message);
        this.lastError = err.message;
        this.isRunning = false;
        resolve(false);
      });

      this.process.on('exit', (code) => {
        console.log(`[DeterministicMatching] Process exited with code ${code}`);
        this.isRunning = false;
      });

      setTimeout(async () => {
        if (!this.isRunning) {
          const healthy = await this.checkHealth();
          if (healthy) {
            this.isRunning = true;
            resolve(true);
          } else {
            console.error('[DeterministicMatching] Startup timeout');
            this.lastError = 'Startup timeout';
            resolve(false);
          }
        }
      }, 60000);
    });
  }

  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async isAvailable(): Promise<boolean> {
    if (this.isRunning) {
      return this.checkHealth();
    }
    return false;
  }

  private async request<T>(endpoint: string, method: 'GET' | 'POST' = 'GET', body?: any): Promise<T> {
    if (!this.isRunning) {
      const started = await this.start();
      if (!started) {
        throw new Error(`AI Layer not available: ${this.lastError || 'Unknown error'}`);
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `AI Layer error: ${response.status}`);
      }

      return response.json();
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error('AI Layer request timed out');
      }
      throw error;
    }
  }

  async match(
    talent: TalentProfileForAI,
    job: JobProfileForAI,
    includeExplanation: boolean = false
  ): Promise<DeterministicMatchResult> {
    return this.request('/match', 'POST', {
      talent,
      job,
      include_explanation: includeExplanation,
    });
  }

  async rankCandidates(
    talents: TalentProfileForAI[],
    job: JobProfileForAI,
    topK: number = 10,
    includeExplanations: boolean = false
  ): Promise<{ matches: DeterministicMatchResult[]; total: number }> {
    return this.request('/rank/candidates', 'POST', {
      talents,
      job,
      top_k: topK,
      include_explanations: includeExplanations,
    });
  }

  async getStats(): Promise<any> {
    return this.request('/stats');
  }

  async getConfig(): Promise<any> {
    return this.request('/config');
  }

  static fromCareerDigitalTwin(cdt: any, id: string, email: string): TalentProfileForAI {
    const personal = cdt.personal_info || {};
    const skills = cdt.technical_skills || {};
    const experience = cdt.work_experience || [];
    const culture = cdt.cultural_assessment || {};

    let totalYears = 0;
    if (Array.isArray(experience)) {
      for (const exp of experience) {
        if (exp.duration_years) {
          totalYears += exp.duration_years;
        } else if (exp.start_date && exp.end_date) {
          const start = new Date(exp.start_date);
          const end = new Date(exp.end_date);
          totalYears += (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365);
        }
      }
    }

    return {
      id,
      full_name: personal.full_name || '',
      email: email || personal.email || '',
      skills: {
        technical_skills: skills.primary_skills || [],
        software_proficiency: skills.software || [],
        certifications: skills.certifications || [],
      },
      experience: {
        years_experience: Math.round(totalYears) || 0,
        disciplines: cdt.discipline ? [cdt.discipline] : [],
        project_types: skills.project_types || [],
        seniority_level: cdt.seniority_level || '',
      },
      culture: {
        work_style: culture.work_style || '',
        values: culture.values || [],
        preferences: culture.preferences || [],
        archetype: culture.archetype || '',
      },
      location: personal.location || '',
      salary_expectation_min: cdt.salary_expectations?.minimum,
      salary_expectation_max: cdt.salary_expectations?.maximum,
    };
  }

  static fromJobPosting(job: any): JobProfileForAI {
    const requirements = job.requirements || {};

    return {
      id: job.id?.toString() || '',
      title: job.title || '',
      company: job.company || '',
      required_skills: {
        technical_skills: requirements.skills || job.skills || job.requiredSkills || [],
        software_proficiency: requirements.software || [],
        certifications: requirements.certifications || [],
      },
      required_experience: {
        years_experience: requirements.yearsExperience || job.experienceLevel || job.requiredExperience || 0,
        disciplines: job.discipline ? [job.discipline] : [],
        project_types: requirements.projectTypes || [],
        seniority_level: job.seniorityLevel || job.seniority || '',
      },
      cultural_fit: {
        work_style: job.workStyle || job.workMode || '',
        values: job.companyValues || [],
        preferences: [],
        archetype: job.culturalArchetype || '',
      },
      location: job.location || '',
      salary_min: job.salaryMin || job.salary?.min,
      salary_max: job.salaryMax || job.salary?.max,
      remote_allowed: job.remoteAllowed || job.remote || job.workMode === 'remote' || false,
    };
  }
}

export const deterministicMatchingService = new DeterministicMatchingService();
export { TalentProfileForAI, JobProfileForAI, DeterministicMatchResult, DeterministicMatchScore };
