import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { 
  users, profiles, talentData, employerData, assessmentSessions, jobPostings,
  syncEvents, aiMatchResults, skillGapAnalysis, culturalAssessments, userIntegrations, userSettings,
  activityInsights, analyticsSessions, analyticsPageViews, analyticsEvents, adminUsers, autodeskCareerSignals,
  campaigns, candidates,
  type User, type InsertUser, type Profile, type TalentData, type EmployerData,
  type AssessmentSession, type JobPosting, type SyncEvent, type AiMatchResult, type SkillGapAnalysisRecord,
  type CulturalAssessment, type InsertCulturalAssessment, type UserIntegration, type InsertUserIntegration,
  type UserSettings, type ActivityInsight, type InsertActivityInsight,
  type AnalyticsSession, type AnalyticsPageView, type AnalyticsEvent, type AdminUser,
  type InsertAnalyticsSession, type InsertAnalyticsPageView, type InsertAnalyticsEvent, type InsertAdminUser,
  type AutodeskCareerSignals, type InsertAutodeskCareerSignals,
  type Campaign, type InsertCampaign, type Candidate, type InsertCandidate
} from "@shared/schema";
import { eq, and, desc, gte, lte, sql, count } from "drizzle-orm";
import bcrypt from "bcrypt";

const connection = postgres(process.env.DATABASE_URL!);
export const db = drizzle(connection);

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
  getTalentDataByPublicSlug(slug: string): Promise<TalentData | undefined>;
  updateTalentData(profileId: string, updates: Partial<TalentData>): Promise<TalentData>;
  updateTalentDataVisibility(profileId: string, isPublic: boolean, publicSlug?: string | null): Promise<TalentData | undefined>;
  
  // User management extended
  getUserByUsername(username: string): Promise<User | undefined>;
  updateUserUsername(userId: string, username: string): Promise<User | undefined>;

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

  // Analytics - Sessions
  createAnalyticsSession(data: InsertAnalyticsSession): Promise<AnalyticsSession>;
  getAnalyticsSession(sessionId: string): Promise<AnalyticsSession | undefined>;
  updateAnalyticsSession(sessionId: string, updates: Partial<AnalyticsSession>): Promise<AnalyticsSession>;
  
  // Analytics - Page Views
  createPageView(data: InsertAnalyticsPageView): Promise<AnalyticsPageView>;
  getPageViews(startDate?: Date, endDate?: Date): Promise<AnalyticsPageView[]>;
  getPageViewsByPath(path: string, startDate?: Date, endDate?: Date): Promise<AnalyticsPageView[]>;
  
  // Analytics - Events
  createEvent(data: InsertAnalyticsEvent): Promise<AnalyticsEvent>;
  getEvents(startDate?: Date, endDate?: Date): Promise<AnalyticsEvent[]>;
  getEventsByType(eventType: string, startDate?: Date, endDate?: Date): Promise<AnalyticsEvent[]>;
  
  // Analytics - Aggregations
  getAnalyticsSummary(startDate?: Date, endDate?: Date): Promise<{
    totalSessions: number;
    totalPageViews: number;
    totalEvents: number;
    uniqueVisitors: number;
    topPages: { path: string; views: number }[];
    topEvents: { eventType: string; elementId: string; count: number }[];
  }>;
  
  // Admin users
  createAdminUser(data: InsertAdminUser): Promise<AdminUser>;
  getAdminByEmail(email: string): Promise<AdminUser | undefined>;
  getAdminById(adminId: string): Promise<AdminUser | undefined>;
  verifyAdminPassword(email: string, password: string): Promise<AdminUser | null>;
  updateAdminLastLogin(adminId: string): Promise<void>;

  // Autodesk career signals
  upsertAutodeskCareerSignals(data: InsertAutodeskCareerSignals): Promise<AutodeskCareerSignals>;
  getAutodeskCareerSignals(userId: string): Promise<AutodeskCareerSignals | undefined>;

  // Campaigns
  createCampaign(data: InsertCampaign): Promise<Campaign>;
  getCampaignsByEmployer(employerId: string): Promise<Campaign[]>;
  getCampaignById(campaignId: string): Promise<Campaign | undefined>;
  getCampaignBySlug(slug: string): Promise<Campaign | undefined>;
  updateCampaign(campaignId: string, updates: Partial<Campaign>): Promise<Campaign>;

  // Candidates
  createCandidate(data: InsertCandidate): Promise<Candidate>;
  getCandidatesByCampaign(campaignId: string): Promise<Candidate[]>;
  getCandidateById(candidateId: string): Promise<Candidate | undefined>;
  updateCandidate(candidateId: string, updates: Partial<Candidate>): Promise<Candidate>;
  getCandidateCountByCampaign(campaignId: string): Promise<number>;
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

  async getTalentDataByPublicSlug(slug: string): Promise<TalentData | undefined> {
    const [talent] = await db.select().from(talentData).where(eq(talentData.publicSlug, slug));
    return talent;
  }

  async updateTalentDataVisibility(profileId: string, isPublic: boolean, publicSlug?: string | null): Promise<TalentData | undefined> {
    const updates: any = { isPublic, updatedAt: new Date() };
    if (publicSlug !== undefined) {
      updates.publicSlug = publicSlug;
    }
    const [talent] = await db.update(talentData)
      .set(updates)
      .where(eq(talentData.profileId, profileId))
      .returning();
    return talent;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async updateUserUsername(userId: string, username: string): Promise<User | undefined> {
    const [user] = await db.update(users)
      .set({ username })
      .where(eq(users.id, userId))
      .returning();
    return user;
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

  // Analytics - Sessions
  async createAnalyticsSession(data: InsertAnalyticsSession): Promise<AnalyticsSession> {
    const [session] = await db.insert(analyticsSessions).values(data as any).returning();
    return session;
  }

  async getAnalyticsSession(sessionId: string): Promise<AnalyticsSession | undefined> {
    const [session] = await db.select().from(analyticsSessions)
      .where(eq(analyticsSessions.sessionId, sessionId));
    return session;
  }

  async updateAnalyticsSession(sessionId: string, updates: Partial<AnalyticsSession>): Promise<AnalyticsSession> {
    const [session] = await db.update(analyticsSessions)
      .set({ ...updates, lastActivityAt: new Date() })
      .where(eq(analyticsSessions.sessionId, sessionId))
      .returning();
    return session;
  }

  // Analytics - Page Views
  async createPageView(data: InsertAnalyticsPageView): Promise<AnalyticsPageView> {
    const [pageView] = await db.insert(analyticsPageViews).values(data as any).returning();
    // Update session page view count
    await db.update(analyticsSessions)
      .set({ 
        pageViews: sql`${analyticsSessions.pageViews} + 1`,
        lastActivityAt: new Date()
      })
      .where(eq(analyticsSessions.sessionId, data.sessionId));
    return pageView;
  }

  async getPageViews(startDate?: Date, endDate?: Date): Promise<AnalyticsPageView[]> {
    let query = db.select().from(analyticsPageViews).orderBy(desc(analyticsPageViews.viewedAt));
    
    if (startDate && endDate) {
      return await db.select().from(analyticsPageViews)
        .where(and(
          gte(analyticsPageViews.viewedAt, startDate),
          lte(analyticsPageViews.viewedAt, endDate)
        ))
        .orderBy(desc(analyticsPageViews.viewedAt));
    }
    
    return await query;
  }

  async getPageViewsByPath(path: string, startDate?: Date, endDate?: Date): Promise<AnalyticsPageView[]> {
    if (startDate && endDate) {
      return await db.select().from(analyticsPageViews)
        .where(and(
          eq(analyticsPageViews.path, path),
          gte(analyticsPageViews.viewedAt, startDate),
          lte(analyticsPageViews.viewedAt, endDate)
        ))
        .orderBy(desc(analyticsPageViews.viewedAt));
    }
    
    return await db.select().from(analyticsPageViews)
      .where(eq(analyticsPageViews.path, path))
      .orderBy(desc(analyticsPageViews.viewedAt));
  }

  // Analytics - Events
  async createEvent(data: InsertAnalyticsEvent): Promise<AnalyticsEvent> {
    const [event] = await db.insert(analyticsEvents).values(data as any).returning();
    // Update session event count
    await db.update(analyticsSessions)
      .set({ 
        totalEvents: sql`${analyticsSessions.totalEvents} + 1`,
        lastActivityAt: new Date()
      })
      .where(eq(analyticsSessions.sessionId, data.sessionId));
    return event;
  }

  async getEvents(startDate?: Date, endDate?: Date): Promise<AnalyticsEvent[]> {
    if (startDate && endDate) {
      return await db.select().from(analyticsEvents)
        .where(and(
          gte(analyticsEvents.createdAt, startDate),
          lte(analyticsEvents.createdAt, endDate)
        ))
        .orderBy(desc(analyticsEvents.createdAt));
    }
    
    return await db.select().from(analyticsEvents).orderBy(desc(analyticsEvents.createdAt));
  }

  async getEventsByType(eventType: string, startDate?: Date, endDate?: Date): Promise<AnalyticsEvent[]> {
    if (startDate && endDate) {
      return await db.select().from(analyticsEvents)
        .where(and(
          eq(analyticsEvents.eventType, eventType),
          gte(analyticsEvents.createdAt, startDate),
          lte(analyticsEvents.createdAt, endDate)
        ))
        .orderBy(desc(analyticsEvents.createdAt));
    }
    
    return await db.select().from(analyticsEvents)
      .where(eq(analyticsEvents.eventType, eventType))
      .orderBy(desc(analyticsEvents.createdAt));
  }

  // Analytics - Aggregations
  async getAnalyticsSummary(startDate?: Date, endDate?: Date): Promise<{
    totalSessions: number;
    totalPageViews: number;
    totalEvents: number;
    uniqueVisitors: number;
    topPages: { path: string; views: number }[];
    topEvents: { eventType: string; elementId: string; count: number }[];
  }> {
    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate || new Date();

    // Get total sessions
    const [sessionsResult] = await db.select({ count: count() }).from(analyticsSessions)
      .where(and(
        gte(analyticsSessions.startedAt, start),
        lte(analyticsSessions.startedAt, end)
      ));

    // Get total page views
    const [pageViewsResult] = await db.select({ count: count() }).from(analyticsPageViews)
      .where(and(
        gte(analyticsPageViews.viewedAt, start),
        lte(analyticsPageViews.viewedAt, end)
      ));

    // Get total events
    const [eventsResult] = await db.select({ count: count() }).from(analyticsEvents)
      .where(and(
        gte(analyticsEvents.createdAt, start),
        lte(analyticsEvents.createdAt, end)
      ));

    // Get unique visitors (unique session IDs)
    const uniqueSessionsResult = await db.selectDistinct({ sessionId: analyticsSessions.sessionId })
      .from(analyticsSessions)
      .where(and(
        gte(analyticsSessions.startedAt, start),
        lte(analyticsSessions.startedAt, end)
      ));

    // Get top pages
    const topPagesResult = await db.select({
      path: analyticsPageViews.path,
      views: count()
    })
      .from(analyticsPageViews)
      .where(and(
        gte(analyticsPageViews.viewedAt, start),
        lte(analyticsPageViews.viewedAt, end)
      ))
      .groupBy(analyticsPageViews.path)
      .orderBy(desc(count()))
      .limit(10);

    // Get top events (button clicks, etc.)
    const topEventsResult = await db.select({
      eventType: analyticsEvents.eventType,
      elementId: analyticsEvents.elementId,
      count: count()
    })
      .from(analyticsEvents)
      .where(and(
        gte(analyticsEvents.createdAt, start),
        lte(analyticsEvents.createdAt, end)
      ))
      .groupBy(analyticsEvents.eventType, analyticsEvents.elementId)
      .orderBy(desc(count()))
      .limit(20);

    return {
      totalSessions: sessionsResult?.count || 0,
      totalPageViews: pageViewsResult?.count || 0,
      totalEvents: eventsResult?.count || 0,
      uniqueVisitors: uniqueSessionsResult.length,
      topPages: topPagesResult.map(p => ({ path: p.path, views: Number(p.views) })),
      topEvents: topEventsResult.map(e => ({ 
        eventType: e.eventType, 
        elementId: e.elementId || 'unknown', 
        count: Number(e.count) 
      })),
    };
  }

  // Admin users
  async createAdminUser(data: InsertAdminUser): Promise<AdminUser> {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    const [admin] = await db.insert(adminUsers).values({
      ...data,
      password: hashedPassword,
    } as any).returning();
    return admin;
  }

  async getAdminByEmail(email: string): Promise<AdminUser | undefined> {
    const [admin] = await db.select().from(adminUsers)
      .where(eq(adminUsers.email, email));
    return admin;
  }

  async getAdminById(adminId: string): Promise<AdminUser | undefined> {
    const [admin] = await db.select().from(adminUsers)
      .where(eq(adminUsers.id, adminId));
    return admin;
  }

  async verifyAdminPassword(email: string, password: string): Promise<AdminUser | null> {
    const admin = await this.getAdminByEmail(email);
    if (!admin) return null;
    
    const isValid = await bcrypt.compare(password, admin.password);
    if (!isValid) return null;
    
    return admin;
  }

  async updateAdminLastLogin(adminId: string): Promise<void> {
    await db.update(adminUsers)
      .set({ lastLoginAt: new Date() })
      .where(eq(adminUsers.id, adminId));
  }

  // Autodesk career signals
  async upsertAutodeskCareerSignals(data: InsertAutodeskCareerSignals): Promise<AutodeskCareerSignals> {
    const existing = await this.getAutodeskCareerSignals(data.userId);
    
    if (existing) {
      const [updated] = await db.update(autodeskCareerSignals)
        .set({
          ...data,
          updatedAt: new Date(),
        } as any)
        .where(eq(autodeskCareerSignals.userId, data.userId))
        .returning();
      return updated;
    }
    
    const [created] = await db.insert(autodeskCareerSignals)
      .values(data as any)
      .returning();
    return created;
  }

  async getAutodeskCareerSignals(userId: string): Promise<AutodeskCareerSignals | undefined> {
    const [signals] = await db.select()
      .from(autodeskCareerSignals)
      .where(eq(autodeskCareerSignals.userId, userId))
      .orderBy(desc(autodeskCareerSignals.syncedAt))
      .limit(1);
    return signals;
  }

  async createCampaign(data: InsertCampaign): Promise<Campaign> {
    const [campaign] = await db.insert(campaigns).values(data as any).returning();
    return campaign;
  }

  async getCampaignsByEmployer(employerId: string): Promise<Campaign[]> {
    return db.select().from(campaigns).where(eq(campaigns.employerId, employerId)).orderBy(desc(campaigns.createdAt));
  }

  async getCampaignById(campaignId: string): Promise<Campaign | undefined> {
    const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
    return campaign;
  }

  async getCampaignBySlug(slug: string): Promise<Campaign | undefined> {
    const [campaign] = await db.select().from(campaigns).where(eq(campaigns.slug, slug));
    return campaign;
  }

  async updateCampaign(campaignId: string, updates: Partial<Campaign>): Promise<Campaign> {
    const [campaign] = await db.update(campaigns).set({ ...updates, updatedAt: new Date() } as any).where(eq(campaigns.id, campaignId)).returning();
    return campaign;
  }

  async createCandidate(data: InsertCandidate): Promise<Candidate> {
    const [candidate] = await db.insert(candidates).values(data as any).returning();
    await db.update(campaigns).set({ candidateCount: sql`candidate_count + 1` } as any).where(eq(campaigns.id, data.campaignId));
    return candidate;
  }

  async getCandidatesByCampaign(campaignId: string): Promise<Candidate[]> {
    return db.select().from(candidates).where(eq(candidates.campaignId, campaignId)).orderBy(desc(candidates.submittedAt));
  }

  async getCandidateById(candidateId: string): Promise<Candidate | undefined> {
    const [candidate] = await db.select().from(candidates).where(eq(candidates.id, candidateId));
    return candidate;
  }

  async updateCandidate(candidateId: string, updates: Partial<Candidate>): Promise<Candidate> {
    const [candidate] = await db.update(candidates).set({ ...updates, updatedAt: new Date() } as any).where(eq(candidates.id, candidateId)).returning();
    return candidate;
  }

  async getCandidateCountByCampaign(campaignId: string): Promise<number> {
    const [result] = await db.select({ count: count() }).from(candidates).where(eq(candidates.campaignId, campaignId));
    return result?.count || 0;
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
