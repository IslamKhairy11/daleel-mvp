import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { 
  users, profiles, talentData, employerData, assessmentSessions, jobPostings,
  syncEvents, aiMatchResults, skillGapAnalysis, culturalAssessments, userIntegrations, userSettings,
  activityInsights,
  type User, type InsertUser, type Profile, type TalentData, type EmployerData,
  type AssessmentSession, type JobPosting, type SyncEvent, type AiMatchResult, type SkillGapAnalysisRecord,
  type CulturalAssessment, type InsertCulturalAssessment, type UserIntegration, type InsertUserIntegration,
  type UserSettings, type ActivityInsight, type InsertActivityInsight
} from "@shared/schema";
import { eq, and, desc, gte } from "drizzle-orm";
import bcrypt from "bcrypt";

const connection = postgres(process.env.DATABASE_URL!);
const db = drizzle(connection);

export interface IStorage {
  // User management
  createUser(user: InsertUser): Promise<User>;
  getUserById(userId: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  verifyPassword(email: string, password: string): Promise<User | null>;
  updateUser(userId: string, updates: Partial<User>): Promise<User>;

  // Profile management
  createProfile(profile: { userId: string; fullName?: string; location?: string; email?: string; avatar?: string | null }): Promise<Profile>;
  getProfileByUserId(userId: string): Promise<Profile | undefined>;
  updateProfile(profileId: string, updates: Partial<Profile>): Promise<Profile>;

  // Talent data
  createTalentData(data: { profileId: string; yearsExperience?: number; skills?: string[]; portfolioUrl?: string; cvFileUrl?: string; careerDigitalTwin?: any }): Promise<TalentData>;
  getTalentDataByProfileId(profileId: string): Promise<TalentData | undefined>;
  updateTalentData(profileId: string, updates: Partial<TalentData>): Promise<TalentData>;

  // Employer data
  createEmployerData(data: { profileId: string; companyName?: string; industry?: string; companySize?: string }): Promise<EmployerData>;
  getEmployerDataByProfileId(profileId: string): Promise<EmployerData | undefined>;
  updateEmployerData(profileId: string, updates: Partial<EmployerData>): Promise<EmployerData>;

  // Assessment sessions
  createAssessmentSession(session: { userId: string; assessmentType: string; downloadUrl?: string }): Promise<AssessmentSession>;
  getAssessmentSession(sessionId: string): Promise<AssessmentSession | undefined>;
  updateAssessmentSession(sessionId: string, updates: Partial<AssessmentSession>): Promise<AssessmentSession>;

  // Job postings
  createJobPosting(job: { 
    employerId: string; 
    title: string; 
    description?: string;
    requiredExperience?: number; 
    requiredSkills?: string[];
    location?: string;
    salaryMin?: number;
    salaryMax?: number;
    workMode?: "remote" | "hybrid" | "onsite";
    seniority?: "junior" | "mid" | "senior" | "lead" | "principal";
    department?: string;
    status?: "active" | "closed";
  }): Promise<JobPosting>;
  getJobPostingsByEmployer(employerId: string): Promise<JobPosting[]>;
  updateJobPosting(jobId: string, updates: Partial<JobPosting>): Promise<JobPosting>;

  // Matching
  findMatchingTalent(requiredSkills: string[], requiredExperience?: number): Promise<any[]>;

  // Sync events
  createSyncEvent(event: { userId: string; source: string; eventType: string; payload?: any }): Promise<SyncEvent>;
  getSyncEventsByUser(userId: string): Promise<SyncEvent[]>;
  updateSyncEvent(eventId: string, updates: Partial<SyncEvent>): Promise<SyncEvent>;

  // AI Match results
  createAiMatchResult(result: { talentId: string; jobId: string; matchScore: number; confidenceScore?: number; missingSkills?: string[]; riskFactors?: string[]; explanation?: string }): Promise<AiMatchResult>;
  getAiMatchResultsByTalent(talentId: string): Promise<AiMatchResult[]>;
  getAiMatchResultsByJob(jobId: string): Promise<AiMatchResult[]>;

  // Skill gap analysis
  createSkillGapAnalysis(analysis: { userId: string; targetRole?: string; currentSkills?: string[]; requiredSkills?: string[]; gapSkills?: string[]; recommendations?: any[]; estimatedTimeMonths?: number }): Promise<SkillGapAnalysisRecord>;
  getSkillGapAnalysisByUser(userId: string): Promise<SkillGapAnalysisRecord[]>;

  // Job postings enhanced
  getAllActiveJobPostings(): Promise<JobPosting[]>;
  getJobPostingById(jobId: string): Promise<JobPosting | undefined>;

  // Profile retrieval
  getProfileById(profileId: string): Promise<Profile | undefined>;
  getAllTalentProfiles(): Promise<{ profile: Profile; talentData: TalentData | null }[]>;

  // Cultural assessments
  createCulturalAssessment(data: InsertCulturalAssessment): Promise<CulturalAssessment>;
  getCulturalAssessmentByUserId(userId: string): Promise<CulturalAssessment | undefined>;
  updateTalentDataCulturalAssessment(profileId: string, result: any): Promise<void>;

  // User integrations (OAuth)
  upsertUserIntegration(data: InsertUserIntegration): Promise<UserIntegration>;
  getUserIntegration(userId: string, provider: string): Promise<UserIntegration | undefined>;
  getAllUserIntegrations(userId: string): Promise<UserIntegration[]>;
  updateUserIntegration(userId: string, provider: string, updates: Partial<UserIntegration>): Promise<UserIntegration>;
  deleteUserIntegration(userId: string, provider: string): Promise<void>;

  // Account management
  deleteUserAccount(userId: string): Promise<void>;

  // User settings
  getUserSettings(userId: string): Promise<UserSettings | undefined>;
  upsertUserSettings(userId: string, settings: Partial<UserSettings>): Promise<UserSettings>;

  // Activity insights
  createActivityInsight(data: InsertActivityInsight): Promise<ActivityInsight>;
  getLatestActivityInsight(userId: string): Promise<ActivityInsight | undefined>;
  getActivityInsightHistory(userId: string, limit?: number): Promise<ActivityInsight[]>;
  getAllTalentUsers(): Promise<User[]>;
}

export class DrizzleStorage implements IStorage {
  async createUser(userData: InsertUser): Promise<User> {
    const hashedPassword = userData.password ? await bcrypt.hash(userData.password, 10) : null;
    const [user] = await db.insert(users).values({
      email: userData.email,
      username: userData.username,
      role: userData.role,
      googleId: userData.googleId,
      password: hashedPassword,
    }).returning();
    return user;
  }

  async getUserById(userId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async verifyPassword(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user || !user.password) return null;
    
    const isValid = await bcrypt.compare(password, user.password);
    return isValid ? user : null;
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<User> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, userId)).returning();
    return user;
  }

  async createProfile(profileData: { userId: string; fullName?: string; location?: string; email?: string; avatar?: string | null }): Promise<Profile> {
    const [profile] = await db.insert(profiles).values(profileData).returning();
    return profile;
  }

  async getProfileByUserId(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async updateProfile(profileId: string, updates: Partial<Profile>): Promise<Profile> {
    const [profile] = await db.update(profiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(profiles.id, profileId))
      .returning();
    return profile;
  }

  async createTalentData(data: { profileId: string; yearsExperience?: number; skills?: string[]; portfolioUrl?: string; cvFileUrl?: string; careerDigitalTwin?: any }): Promise<TalentData> {
    const [talent] = await db.insert(talentData).values(data).returning();
    return talent;
  }

  async getTalentDataByProfileId(profileId: string): Promise<TalentData | undefined> {
    const [talent] = await db.select().from(talentData).where(eq(talentData.profileId, profileId));
    return talent;
  }

  async updateTalentData(profileId: string, updates: Partial<TalentData>): Promise<TalentData> {
    const [talent] = await db.update(talentData)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(talentData.profileId, profileId))
      .returning();
    return talent;
  }

  async createEmployerData(data: { profileId: string; companyName?: string; industry?: string; companySize?: string }): Promise<EmployerData> {
    const [employer] = await db.insert(employerData).values(data).returning();
    return employer;
  }

  async getEmployerDataByProfileId(profileId: string): Promise<EmployerData | undefined> {
    const [employer] = await db.select().from(employerData).where(eq(employerData.profileId, profileId));
    return employer;
  }

  async updateEmployerData(profileId: string, updates: Partial<EmployerData>): Promise<EmployerData> {
    const [employer] = await db.update(employerData)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(employerData.profileId, profileId))
      .returning();
    return employer;
  }

  async createAssessmentSession(sessionData: { userId: string; assessmentType: string; downloadUrl?: string }): Promise<AssessmentSession> {
    const [session] = await db.insert(assessmentSessions).values(sessionData).returning();
    return session;
  }

  async getAssessmentSession(sessionId: string): Promise<AssessmentSession | undefined> {
    const [session] = await db.select().from(assessmentSessions).where(eq(assessmentSessions.id, sessionId));
    return session;
  }

  async updateAssessmentSession(sessionId: string, updates: Partial<AssessmentSession>): Promise<AssessmentSession> {
    const [session] = await db.update(assessmentSessions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(assessmentSessions.id, sessionId))
      .returning();
    return session;
  }

  async createJobPosting(jobData: { 
    employerId: string; 
    title: string; 
    description?: string;
    requiredExperience?: number; 
    requiredSkills?: string[];
    location?: string;
    salaryMin?: number;
    salaryMax?: number;
    workMode?: "remote" | "hybrid" | "onsite";
    seniority?: "junior" | "mid" | "senior" | "lead" | "principal";
    department?: string;
    status?: "active" | "closed";
  }): Promise<JobPosting> {
    const [job] = await db.insert(jobPostings).values(jobData).returning();
    return job;
  }

  async getJobPostingsByEmployer(employerId: string): Promise<JobPosting[]> {
    return await db.select().from(jobPostings).where(eq(jobPostings.employerId, employerId));
  }

  async updateJobPosting(jobId: string, updates: Partial<JobPosting>): Promise<JobPosting> {
    const [job] = await db.update(jobPostings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(jobPostings.id, jobId))
      .returning();
    return job;
  }

  async findMatchingTalent(requiredSkills: string[], requiredExperience?: number): Promise<any[]> {
    // Query joining profiles and talentData to find matching talent
    const query = db.select({
      profile: profiles,
      talent: talentData,
    })
    .from(profiles)
    .leftJoin(talentData, eq(profiles.id, talentData.profileId));

    const results = await query;
    
    return results.filter(result => result.talent !== null).map(result => {
      const talent = result.talent!; // Safe assertion after filter
      
      const skillMatches = requiredSkills.filter(skill => 
        talent.skills?.some(s => s.toLowerCase().includes(skill.toLowerCase()))
      ).length;
      
      const experienceMatch = requiredExperience ? 
        (talent.yearsExperience || 0) >= requiredExperience : true;
      
      const verifiedSkillBonus = talent.verifiedSkills?.['revit_L1']?.status === 'verified' ? 0.2 : 0;
      
      const score = Math.min(100, Math.round(
        ((experienceMatch ? 1 : 0.5) + 
         (skillMatches / requiredSkills.length) + 
         verifiedSkillBonus) * 33.33
      ));

      return {
        ...result.profile,
        ...talent,
        matchScore: score,
      };
    }).sort((a, b) => b.matchScore - a.matchScore);
  }

  // Sync events
  async createSyncEvent(event: { userId: string; source: string; eventType: string; payload?: any }): Promise<SyncEvent> {
    const [syncEvent] = await db.insert(syncEvents).values(event as any).returning();
    return syncEvent;
  }

  async getSyncEventsByUser(userId: string): Promise<SyncEvent[]> {
    return await db.select().from(syncEvents).where(eq(syncEvents.userId, userId)).orderBy(desc(syncEvents.createdAt));
  }

  async updateSyncEvent(eventId: string, updates: Partial<SyncEvent>): Promise<SyncEvent> {
    const [syncEvent] = await db.update(syncEvents).set(updates).where(eq(syncEvents.id, eventId)).returning();
    return syncEvent;
  }

  // AI Match results
  async createAiMatchResult(result: { talentId: string; jobId: string; matchScore: number; confidenceScore?: number; missingSkills?: string[]; riskFactors?: string[]; explanation?: string }): Promise<AiMatchResult> {
    const [matchResult] = await db.insert(aiMatchResults).values(result as any).returning();
    return matchResult;
  }

  async getAiMatchResultsByTalent(talentId: string): Promise<AiMatchResult[]> {
    return await db.select().from(aiMatchResults).where(eq(aiMatchResults.talentId, talentId)).orderBy(desc(aiMatchResults.matchScore));
  }

  async getAiMatchResultsByJob(jobId: string): Promise<AiMatchResult[]> {
    return await db.select().from(aiMatchResults).where(eq(aiMatchResults.jobId, jobId)).orderBy(desc(aiMatchResults.matchScore));
  }

  // Skill gap analysis
  async createSkillGapAnalysis(analysis: { userId: string; targetRole?: string; currentSkills?: string[]; requiredSkills?: string[]; gapSkills?: string[]; recommendations?: any[]; estimatedTimeMonths?: number }): Promise<SkillGapAnalysisRecord> {
    const [gap] = await db.insert(skillGapAnalysis).values(analysis as any).returning();
    return gap;
  }

  async getSkillGapAnalysisByUser(userId: string): Promise<SkillGapAnalysisRecord[]> {
    return await db.select().from(skillGapAnalysis).where(eq(skillGapAnalysis.userId, userId)).orderBy(desc(skillGapAnalysis.createdAt));
  }

  // Job postings enhanced
  async getAllActiveJobPostings(): Promise<JobPosting[]> {
    return await db.select().from(jobPostings).where(eq(jobPostings.status, "active"));
  }

  async getJobPostingById(jobId: string): Promise<JobPosting | undefined> {
    const [job] = await db.select().from(jobPostings).where(eq(jobPostings.id, jobId));
    return job;
  }

  // Profile retrieval
  async getProfileById(profileId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, profileId));
    return profile;
  }

  async getAllTalentProfiles(): Promise<{ profile: Profile; talentData: TalentData | null }[]> {
    const allProfiles = await db.select().from(profiles);
    const talentProfiles = await Promise.all(
      allProfiles.map(async (profile) => {
        const talent = await this.getTalentDataByProfileId(profile.id);
        return { profile, talentData: talent || null };
      })
    );
    return talentProfiles.filter(p => p.talentData !== null);
  }

  // Cultural assessments
  async createCulturalAssessment(data: InsertCulturalAssessment): Promise<CulturalAssessment> {
    const [assessment] = await db.insert(culturalAssessments).values(data as any).returning();
    return assessment;
  }

  async getCulturalAssessmentByUserId(userId: string): Promise<CulturalAssessment | undefined> {
    const [assessment] = await db.select().from(culturalAssessments)
      .where(eq(culturalAssessments.userId, userId))
      .orderBy(desc(culturalAssessments.createdAt))
      .limit(1);
    return assessment;
  }

  async updateTalentDataCulturalAssessment(profileId: string, result: any): Promise<void> {
    const existing = await this.getTalentDataByProfileId(profileId);
    if (existing) {
      const currentTwin = existing.careerDigitalTwin || {};
      const updatedTwin = {
        ...currentTwin,
        cultural_fit: {
          archetype: determineArchetype(result),
          cultural_fit_vector: result.cultural_fit_vector,
          work_personality: result.work_personality,
          work_style: result.work_style,
          team_behavior: result.team_behavior,
          communication_style: result.communication_style,
          values_profile: result.values_profile,
          pressure_profile: result.pressure_profile,
          motivation_drivers: result.motivation_drivers,
          assessed_at: new Date().toISOString(),
        },
        assessment_scores: {
          ...currentTwin.assessment_scores,
          cultural_fit: {
            team_orientation: Math.round((result.cultural_fit_vector?.team_compatibility || 0.75) * 100),
            innovation: Math.round((result.values_profile?.innovation || 0.7) * 100),
            adaptability: Math.round((result.cultural_fit_vector?.culture_adaptability || 0.7) * 100),
            communication_style: result.communication_style?.conflict_response || "adaptive",
            work_discipline: Math.round((result.cultural_fit_vector?.work_discipline || 0.7) * 100),
            leadership_potential: Math.round((result.cultural_fit_vector?.leadership_potential || 0.7) * 100),
            pressure_resilience: Math.round((result.cultural_fit_vector?.pressure_resilience || 0.7) * 100),
          },
          personality: {
            work_style: (result.work_style?.planning_orientation || 0.5) > 0.6 ? "structured" : "flexible",
            conscientiousness: Math.round((result.work_personality?.conscientiousness || 0.7) * 100),
            openness: Math.round((result.work_personality?.openness_to_change || 0.7) * 100),
            stress_tolerance: Math.round((result.work_personality?.stress_tolerance || 0.7) * 100),
            collaboration: Math.round((result.work_personality?.collaboration || 0.7) * 100),
          },
        },
      };
      await db.update(talentData).set({ careerDigitalTwin: updatedTwin as any }).where(eq(talentData.profileId, profileId));
    }
  }

  async upsertUserIntegration(data: InsertUserIntegration): Promise<UserIntegration> {
    const existing = await this.getUserIntegration(data.userId, data.provider);
    
    if (existing) {
      const [updated] = await db.update(userIntegrations)
        .set({
          ...(data as any),
          updatedAt: new Date(),
        })
        .where(and(
          eq(userIntegrations.userId, data.userId),
          eq(userIntegrations.provider, data.provider)
        ))
        .returning();
      return updated;
    }
    
    const [integration] = await db.insert(userIntegrations).values(data as any).returning();
    return integration;
  }

  async getUserIntegration(userId: string, provider: string): Promise<UserIntegration | undefined> {
    const [integration] = await db.select().from(userIntegrations)
      .where(and(
        eq(userIntegrations.userId, userId),
        eq(userIntegrations.provider, provider as any)
      ));
    return integration;
  }

  async getAllUserIntegrations(userId: string): Promise<UserIntegration[]> {
    return await db.select().from(userIntegrations)
      .where(eq(userIntegrations.userId, userId));
  }

  async updateUserIntegration(userId: string, provider: string, updates: Partial<UserIntegration>): Promise<UserIntegration> {
    const [updated] = await db.update(userIntegrations)
      .set({
        ...(updates as any),
        updatedAt: new Date(),
      })
      .where(and(
        eq(userIntegrations.userId, userId),
        eq(userIntegrations.provider, provider as any)
      ))
      .returning();
    return updated;
  }

  async deleteUserIntegration(userId: string, provider: string): Promise<void> {
    await db.delete(userIntegrations)
      .where(and(
        eq(userIntegrations.userId, userId),
        eq(userIntegrations.provider, provider as any)
      ));
  }

  async deleteUserAccount(userId: string): Promise<void> {
    const profile = await this.getProfileByUserId(userId);
    
    if (profile) {
      await db.delete(talentData).where(eq(talentData.profileId, profile.id));
      await db.delete(employerData).where(eq(employerData.profileId, profile.id));
    }
    
    await db.delete(userSettings).where(eq(userSettings.userId, userId));
    await db.delete(userIntegrations).where(eq(userIntegrations.userId, userId));
    await db.delete(culturalAssessments).where(eq(culturalAssessments.userId, userId));
    await db.delete(assessmentSessions).where(eq(assessmentSessions.userId, userId));
    await db.delete(syncEvents).where(eq(syncEvents.userId, userId));
    await db.delete(aiMatchResults).where(eq(aiMatchResults.talentId, userId));
    await db.delete(skillGapAnalysis).where(eq(skillGapAnalysis.userId, userId));
    
    if (profile) {
      await db.delete(profiles).where(eq(profiles.id, profile.id));
    }
    
    await db.delete(users).where(eq(users.id, userId));
  }

  async getUserSettings(userId: string): Promise<UserSettings | undefined> {
    const [settings] = await db.select().from(userSettings)
      .where(eq(userSettings.userId, userId));
    return settings;
  }

  async upsertUserSettings(userId: string, settings: Partial<UserSettings>): Promise<UserSettings> {
    const existing = await this.getUserSettings(userId);
    
    if (existing) {
      const [updated] = await db.update(userSettings)
        .set({
          ...settings,
          updatedAt: new Date(),
        })
        .where(eq(userSettings.userId, userId))
        .returning();
      return updated;
    }
    
    const [created] = await db.insert(userSettings).values({
      userId,
      ...settings,
    } as any).returning();
    return created;
  }

  async createActivityInsight(data: InsertActivityInsight): Promise<ActivityInsight> {
    const [insight] = await db.insert(activityInsights).values(data as any).returning();
    return insight;
  }

  async getLatestActivityInsight(userId: string): Promise<ActivityInsight | undefined> {
    const [insight] = await db.select().from(activityInsights)
      .where(eq(activityInsights.userId, userId))
      .orderBy(desc(activityInsights.analysisDate))
      .limit(1);
    return insight;
  }

  async getActivityInsightHistory(userId: string, limit: number = 30): Promise<ActivityInsight[]> {
    return await db.select().from(activityInsights)
      .where(eq(activityInsights.userId, userId))
      .orderBy(desc(activityInsights.analysisDate))
      .limit(limit);
  }

  async getAllTalentUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.role, "talent"));
  }
}

function determineArchetype(result: any): string {
  const vector = result.cultural_fit_vector || {};
  const leadership = vector.leadership_potential || 0.5;
  const teamCompat = vector.team_compatibility || 0.5;
  const workDiscipline = vector.work_discipline || 0.5;
  const cultureAdapt = vector.culture_adaptability || 0.5;
  
  if (leadership > 0.7 && teamCompat > 0.6) return "Leader";
  if (teamCompat > 0.75) return "Collaborator";
  if (workDiscipline > 0.75) return "Analyst";
  if (cultureAdapt > 0.75 && result.values_profile?.innovation > 0.7) return "Innovator";
  if (result.motivation_drivers?.mastery > 0.7) return "Specialist";
  return "Balanced Professional";
}

export const storage = new DrizzleStorage();
