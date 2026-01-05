/**
 * AI Layer Client
 * Node.js service to communicate with the Python AI layer microservice
 * 
 * Note: This client is optional. If the AI layer is not running,
 * the main app will fall back to the existing matching logic.
 */

const AI_LAYER_URL = process.env.AI_LAYER_URL || "http://localhost:8001";
const AI_LAYER_TIMEOUT = parseInt(process.env.AI_LAYER_TIMEOUT || "30000");

// Use native fetch (Node 18+) or require node-fetch for older versions
const fetchFn: typeof fetch = typeof globalThis.fetch === 'function' 
  ? globalThis.fetch 
  : require('node-fetch');

interface SkillProfile {
  technical_skills: string[];
  software_proficiency: string[];
  certifications: string[];
}

interface ExperienceProfile {
  years_experience: number;
  disciplines: string[];
  project_types: string[];
  seniority_level: string;
}

interface CulturalProfile {
  work_style: string;
  values: string[];
  preferences: string[];
  archetype: string;
}

export interface TalentProfile {
  id: string;
  full_name: string;
  email: string;
  skills: SkillProfile;
  experience: ExperienceProfile;
  culture: CulturalProfile;
  location: string;
  salary_expectation_min?: number;
  salary_expectation_max?: number;
}

export interface JobProfile {
  id: string;
  title: string;
  company: string;
  required_skills: SkillProfile;
  required_experience: ExperienceProfile;
  cultural_fit: CulturalProfile;
  location: string;
  salary_min?: number;
  salary_max?: number;
  remote_allowed: boolean;
}

export interface MatchScore {
  skills_score: number;
  experience_score: number;
  culture_score: number;
  constraints_score: number;
  total_score: number;
}

export interface ExplanationData {
  success: boolean;
  explanation: string;
  top_strengths: string[];
  potential_gaps: string[];
  fallback_used: boolean;
}

export interface MatchResult {
  talent_id: string;
  job_id: string;
  score: MatchScore;
  match_reasons: string[];
  explanation?: string;
  explanation_data?: ExplanationData;
}

export interface SearchResult {
  id: string;
  similarity: number;
  metadata: Record<string, any>;
}

class AILayerClient {
  private baseUrl: string;
  private timeout: number;
  private available: boolean | null = null;

  constructor(baseUrl: string = AI_LAYER_URL, timeout: number = AI_LAYER_TIMEOUT) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  private async request<T>(
    endpoint: string,
    method: "GET" | "POST" = "GET",
    body?: any
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetchFn(`${this.baseUrl}${endpoint}`, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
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
      if (error.name === "AbortError") {
        throw new Error("AI Layer request timed out");
      }
      throw error;
    }
  }

  /**
   * Check if the AI layer is available
   */
  async isAvailable(): Promise<boolean> {
    if (this.available !== null) {
      return this.available;
    }

    try {
      await this.request<any>("/health");
      this.available = true;
      console.log("[AILayerClient] AI Layer is available");
      return true;
    } catch (error) {
      this.available = false;
      console.log("[AILayerClient] AI Layer not available, using fallback");
      return false;
    }
  }

  /**
   * Get current configuration
   */
  async getConfig(): Promise<{
    weights: Record<string, number>;
    embedding_model: string;
    embedding_dim: number;
    llm_backend: string;
  }> {
    return this.request("/config");
  }

  /**
   * Match a single talent to a job
   */
  async match(
    talent: TalentProfile,
    job: JobProfile,
    includeExplanation: boolean = false
  ): Promise<MatchResult> {
    return this.request("/match", "POST", {
      talent,
      job,
      include_explanation: includeExplanation,
    });
  }

  /**
   * Rank multiple candidates for a job
   */
  async rankCandidates(
    talents: TalentProfile[],
    job: JobProfile,
    topK: number = 10,
    includeExplanations: boolean = false
  ): Promise<{ matches: MatchResult[]; total: number }> {
    return this.request("/rank/candidates", "POST", {
      talents,
      job,
      top_k: topK,
      include_explanations: includeExplanations,
    });
  }

  /**
   * Rank jobs for a talent
   */
  async rankJobs(
    talent: TalentProfile,
    jobs: JobProfile[],
    topK: number = 10,
    includeExplanations: boolean = false
  ): Promise<{ matches: MatchResult[]; total: number }> {
    return this.request("/rank/jobs", "POST", {
      talent,
      jobs,
      top_k: topK,
      include_explanations: includeExplanations,
    });
  }

  /**
   * Generate embeddings for texts
   */
  async getEmbeddings(texts: string[]): Promise<{
    embeddings: number[][];
    dimension: number;
  }> {
    return this.request("/embeddings", "POST", { texts });
  }

  /**
   * Index talents for vector search
   */
  async indexTalents(talents: TalentProfile[]): Promise<{
    indexed: number;
    total: number;
  }> {
    return this.request("/index/talents", "POST", { talents });
  }

  /**
   * Index jobs for vector search
   */
  async indexJobs(jobs: JobProfile[]): Promise<{
    indexed: number;
    total: number;
  }> {
    return this.request("/index/jobs", "POST", { jobs });
  }

  /**
   * Vector similarity search
   */
  async search(
    queryText: string,
    k: number = 10,
    searchType: "talents" | "jobs" = "talents"
  ): Promise<{ results: SearchResult[]; total: number }> {
    return this.request("/search", "POST", {
      query_text: queryText,
      k,
      search_type: searchType,
    });
  }

  /**
   * Convert CareerDigitalTwin to TalentProfile format
   */
  static fromCareerDigitalTwin(cdt: any, id: string, email: string): TalentProfile {
    const personal = cdt.personal_info || {};
    const skills = cdt.technical_skills || {};
    const experience = cdt.work_experience || [];
    const culture = cdt.cultural_assessment || {};

    // Extract years of experience from work history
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
      full_name: personal.full_name || "",
      email: email || personal.email || "",
      skills: {
        technical_skills: skills.primary_skills || [],
        software_proficiency: skills.software || [],
        certifications: skills.certifications || [],
      },
      experience: {
        years_experience: Math.round(totalYears) || 0,
        disciplines: cdt.discipline ? [cdt.discipline] : [],
        project_types: skills.project_types || [],
        seniority_level: cdt.seniority_level || "",
      },
      culture: {
        work_style: culture.work_style || "",
        values: culture.values || [],
        preferences: culture.preferences || [],
        archetype: culture.archetype || "",
      },
      location: personal.location || "",
      salary_expectation_min: cdt.salary_expectations?.minimum,
      salary_expectation_max: cdt.salary_expectations?.maximum,
    };
  }

  /**
   * Convert JobPosting to JobProfile format
   */
  static fromJobPosting(job: any): JobProfile {
    const requirements = job.requirements || {};

    return {
      id: job.id?.toString() || "",
      title: job.title || "",
      company: job.company || "",
      required_skills: {
        technical_skills: requirements.skills || job.skills || [],
        software_proficiency: requirements.software || [],
        certifications: requirements.certifications || [],
      },
      required_experience: {
        years_experience: requirements.yearsExperience || job.experienceLevel || 0,
        disciplines: job.discipline ? [job.discipline] : [],
        project_types: requirements.projectTypes || [],
        seniority_level: job.seniorityLevel || "",
      },
      cultural_fit: {
        work_style: job.workStyle || "",
        values: job.companyValues || [],
        preferences: [],
        archetype: job.culturalArchetype || "",
      },
      location: job.location || "",
      salary_min: job.salaryMin || job.salary?.min,
      salary_max: job.salaryMax || job.salary?.max,
      remote_allowed: job.remoteAllowed || job.remote || false,
    };
  }
}

// Singleton instance
export const aiLayerClient = new AILayerClient();

export default AILayerClient;
