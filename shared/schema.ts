import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  username: text("username"),
  password: text("password"),
  role: varchar("role", { enum: ["talent", "employer"] }).notNull(),
  googleId: text("google_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const profiles = pgTable("profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  fullName: text("full_name"),
  location: text("location"),
  email: text("email"),
  avatar: text("avatar"),
  cultureArchetype: varchar("culture_archetype", { enum: ["innovator", "collaborator", "analyst"] }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const talentData = pgTable("talent_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  profileId: varchar("profile_id").references(() => profiles.id).notNull(),
  yearsExperience: integer("years_experience"),
  skills: text("skills").array(),
  portfolioUrl: text("portfolio_url"),
  publicSlug: text("public_slug").unique(),
  isPublic: boolean("is_public").default(false),
  verifiedSkills: jsonb("verified_skills").$type<{
    [key: string]: {
      status: "verified" | "pending" | "failed";
      score?: number;
      completedAt?: string;
    };
  }>(),
  cvFileUrl: text("cv_file_url"),
  careerDigitalTwin: jsonb("career_digital_twin").$type<{
    id?: string;
    personal_info?: {
      full_name?: string;
      nationality?: string;
      location?: string;
      preferred_countries?: string[];
      contact?: {
        email?: string;
        linkedin?: string;
      };
    };
    professional_summary?: {
      title?: string;
      summary?: string;
      years_of_experience?: number;
      career_level?: string;
      employment_status?: string;
      availability?: string;
      discipline?: "mechanical" | "electrical" | "architectural" | "structural" | "other";
    };
    skills?: {
      technical_skills?: {
        [category: string]: string[];
      };
      soft_skills?: string[];
    };
    certifications?: Array<{
      name: string;
      year: number;
    }>;
    projects?: Array<{
      project_name: string;
      role: string;
      scope?: string[];
      tools_used?: string[];
      project_size?: string;
      year: number;
      key_achievements?: string[];
    }>;
    assessment_scores?: {
      technical_test?: {
        [key: string]: number;
      };
      cultural_fit?: {
        team_orientation?: number;
        innovation?: number;
        adaptability?: number;
        communication_style?: string;
      };
      personality?: {
        MBTI_type?: string;
        work_style?: string;
      };
    };
    career_preferences?: {
      desired_roles?: string[];
      industries?: string[];
      salary_expectation_usd?: [number, number];
      work_mode?: string;
      preferred_team_culture?: string[];
    };
    digital_twin_metadata?: {
      version?: string;
      last_updated?: string;
      is_complete?: boolean;
    };
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const employerData = pgTable("employer_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  profileId: varchar("profile_id").references(() => profiles.id).notNull(),
  companyName: text("company_name"),
  industry: text("industry"),
  companySize: text("company_size"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const assessmentSessions = pgTable("assessment_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  assessmentType: varchar("assessment_type").notNull(),
  status: varchar("status", { enum: ["in_progress", "submitted_for_review", "completed", "expired"] }).notNull().default("in_progress"),
  startTime: timestamp("start_time").defaultNow(),
  submissionUrl: text("submission_url"),
  downloadUrl: text("download_url"),
  submittedFile: text("submitted_file"),
  score: integer("score"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const jobPostings = pgTable("job_postings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employerId: varchar("employer_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  requiredExperience: integer("required_experience"),
  requiredSkills: text("required_skills").array(),
  location: text("location"),
  salaryMin: integer("salary_min"),
  salaryMax: integer("salary_max"),
  workMode: varchar("work_mode", { enum: ["remote", "hybrid", "onsite"] }),
  industry: text("industry"),
  companyName: text("company_name"),
  status: varchar("status", { enum: ["active", "closed"] }).notNull().default("active"),
  candidatesRevealed: boolean("candidates_revealed").default(false),
  jobEmbedding: jsonb("job_embedding").$type<number[]>(),
  seniority: varchar("seniority", { enum: ["junior", "mid", "senior", "lead", "principal"] }),
  cultureFit: jsonb("culture_fit").$type<{
    teamOrientation?: string;
    workStyle?: string;
    communicationStyle?: string;
    values?: string[];
  }>(),
  department: text("department"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const syncEvents = pgTable("sync_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  source: varchar("source", { enum: ["linkedin", "github", "autodesk", "google_calendar", "coursera", "udemy", "manual"] }).notNull(),
  eventType: varchar("event_type").notNull(),
  payload: jsonb("payload"),
  status: varchar("status", { enum: ["pending", "processing", "completed", "failed"] }).notNull().default("pending"),
  errorMessage: text("error_message"),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const aiMatchResults = pgTable("ai_match_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  talentId: varchar("talent_id").references(() => users.id).notNull(),
  jobId: varchar("job_id").references(() => jobPostings.id).notNull(),
  matchScore: real("match_score").notNull(),
  confidenceScore: real("confidence_score"),
  missingSkills: text("missing_skills").array(),
  riskFactors: jsonb("risk_factors").$type<string[]>(),
  explanation: text("explanation"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const skillGapAnalysis = pgTable("skill_gap_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  targetRole: text("target_role"),
  currentSkills: jsonb("current_skills").$type<string[]>(),
  requiredSkills: jsonb("required_skills").$type<string[]>(),
  gapSkills: jsonb("gap_skills").$type<string[]>(),
  recommendations: jsonb("recommendations").$type<{
    skill: string;
    priority: string;
    resources: { title: string; url: string; type: string }[];
  }[]>(),
  estimatedTimeMonths: integer("estimated_time_months"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const pipelineCandidates = pgTable("pipeline_candidates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").references(() => jobPostings.id).notNull(),
  talentId: varchar("talent_id").references(() => users.id).notNull(),
  stage: varchar("stage", { enum: ["applied", "ai_screened", "shortlisted", "interviewing", "offer", "hired", "rejected"] }).notNull().default("applied"),
  stageOrder: integer("stage_order").default(0),
  notes: text("notes"),
  interviewScore: integer("interview_score"),
  cultureFitScore: integer("culture_fit_score"),
  technicalScore: integer("technical_score"),
  scheduledInterviewDate: timestamp("scheduled_interview_date"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const employerTeam = pgTable("employer_team", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employerId: varchar("employer_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  role: text("role"),
  department: text("department"),
  avatarUrl: text("avatar_url"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const companyProfile = pgTable("company_profile", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employerId: varchar("employer_id").references(() => users.id).notNull().unique(),
  companyName: text("company_name").notNull(),
  industry: text("industry"),
  companySize: text("company_size"),
  location: text("location"),
  website: text("website"),
  description: text("description"),
  culture: text("culture"),
  benefits: text("benefits").array(),
  logoUrl: text("logo_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const interviewQuestions = pgTable("interview_questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employerId: varchar("employer_id").references(() => users.id).notNull(),
  jobId: varchar("job_id").references(() => jobPostings.id),
  role: text("role").notNull(),
  seniority: text("seniority"),
  skillFocus: text("skill_focus"),
  questions: jsonb("questions").$type<{
    question: string;
    category: string;
    expectedAnswer?: string;
    scoringRubric?: string;
  }[]>(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  username: true,
  password: true,
  role: true,
  googleId: true,
});

export const insertProfileSchema = createInsertSchema(profiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTalentDataSchema = createInsertSchema(talentData).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEmployerDataSchema = createInsertSchema(employerData).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAssessmentSessionSchema = createInsertSchema(assessmentSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertJobPostingSchema = createInsertSchema(jobPostings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSyncEventSchema = createInsertSchema(syncEvents).omit({
  id: true,
  createdAt: true,
});

export const insertAiMatchResultSchema = createInsertSchema(aiMatchResults).omit({
  id: true,
  createdAt: true,
});

export const insertSkillGapAnalysisSchema = createInsertSchema(skillGapAnalysis).omit({
  id: true,
  createdAt: true,
});

export const insertPipelineCandidateSchema = createInsertSchema(pipelineCandidates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEmployerTeamSchema = createInsertSchema(employerTeam).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCompanyProfileSchema = createInsertSchema(companyProfile).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertInterviewQuestionsSchema = createInsertSchema(interviewQuestions).omit({
  id: true,
  createdAt: true,
});

// User Settings table - stores notification and privacy preferences
export const userSettings = pgTable("user_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  emailAlerts: boolean("email_alerts").default(true),
  jobMatches: boolean("job_matches").default(true),
  profileViews: boolean("profile_views").default(false),
  weeklyDigest: boolean("weekly_digest").default(true),
  profileVisible: boolean("profile_visible").default(true),
  showEmail: boolean("show_email").default(false),
  showPhone: boolean("show_phone").default(false),
  allowMessages: boolean("allow_messages").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSettingsSchema = createInsertSchema(userSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type UserSettings = typeof userSettings.$inferSelect;
export type InsertUserSettings = z.infer<typeof insertUserSettingsSchema>;

// OAuth Integrations table - stores connected external accounts
export const userIntegrations = pgTable("user_integrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  provider: varchar("provider", { enum: ["linkedin", "github", "autodesk", "google_calendar", "coursera"] }).notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at"),
  providerUserId: text("provider_user_id"),
  providerEmail: text("provider_email"),
  providerData: jsonb("provider_data").$type<{
    profile?: any;
    repos?: any[];
    experience?: any[];
    education?: any[];
    courses?: any[];
    certifications?: any[];
    hubs?: { id: string; name: string; region?: string }[];
    projects?: { id: string; name: string; hubId: string; type?: string }[];
  }>(),
  lastSyncAt: timestamp("last_sync_at"),
  status: varchar("status", { enum: ["connected", "expired", "disconnected"] }).notNull().default("connected"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserIntegrationSchema = createInsertSchema(userIntegrations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type UserIntegration = typeof userIntegrations.$inferSelect;
export type InsertUserIntegration = z.infer<typeof insertUserIntegrationSchema>;

// Cultural Assessment Results table
export const culturalAssessments = pgTable("cultural_assessments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  profileId: varchar("profile_id").references(() => profiles.id),
  status: varchar("status", { enum: ["in_progress", "completed"] }).notNull().default("in_progress"),
  responses: jsonb("responses").$type<{
    questionId: string;
    answer: number | string;
  }[]>(),
  workPersonality: jsonb("work_personality").$type<{
    conscientiousness: number;
    openness_to_change: number;
    stress_tolerance: number;
    collaboration: number;
    assertiveness: number;
  }>(),
  workStyle: jsonb("work_style").$type<{
    planning_orientation: number;
    execution_speed: number;
    detail_focus: number;
    ambiguity_tolerance: number;
  }>(),
  teamBehavior: jsonb("team_behavior").$type<{
    primary_team_role: string;
    leadership_initiative: number;
    ownership_level: number;
    collaboration_preference: string;
  }>(),
  communicationStyle: jsonb("communication_style").$type<{
    directness: number;
    feedback_receptiveness: number;
    conflict_response: string;
    stakeholder_management: number;
  }>(),
  valuesProfile: jsonb("values_profile").$type<{
    accountability: number;
    innovation: number;
    structure_preference: number;
    autonomy_need: number;
    hierarchy_tolerance: number;
    transparency: number;
  }>(),
  pressureProfile: jsonb("pressure_profile").$type<{
    risk_appetite: string;
    change_resilience: number;
    deadline_pressure_response: string;
  }>(),
  motivationDrivers: jsonb("motivation_drivers").$type<{
    autonomy: number;
    mastery: number;
    purpose: number;
    recognition: number;
    compensation_sensitivity: number;
  }>(),
  culturalFitVector: jsonb("cultural_fit_vector").$type<{
    work_discipline: number;
    team_compatibility: number;
    leadership_potential: number;
    culture_adaptability: number;
    pressure_resilience: number;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCulturalAssessmentSchema = createInsertSchema(culturalAssessments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Assessment endpoint validation schemas
export const createAssessmentRequestSchema = z.object({
  userId: z.string().uuid(),
  assessmentType: z.string().min(1),
});

export const updateAssessmentStatusSchema = z.object({
  status: z.enum(["in_progress", "submitted_for_review", "completed", "expired"]),
});

export const completeAssessmentRequestSchema = z.object({
  score: z.number().min(0).max(100).optional(),
});

// Activity Insights table - stores AI-analyzed talent activity for employer review
export const activityInsights = pgTable("activity_insights", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  analysisDate: timestamp("analysis_date").notNull().defaultNow(),
  activityScore: real("activity_score"),
  profileCompleteness: real("profile_completeness"),
  engagementLevel: varchar("engagement_level", { enum: ["high", "medium", "low", "inactive"] }),
  lastActivityDate: timestamp("last_activity_date"),
  connectionPointsAnalyzed: integer("connection_points_analyzed"),
  insights: jsonb("insights").$type<{
    summary: string;
    strengths: string[];
    areas_for_improvement: string[];
    recent_activities: { type: string; date: string; description: string }[];
    linkedin_data?: {
      profile_strength: string;
      interests_extracted: string[];
      culture_indicators: string[];
    };
    github_data?: {
      coding_activity: string;
      tech_focus: string[];
      collaboration_level: string;
    };
    recommendations: string[];
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertActivityInsightSchema = createInsertSchema(activityInsights).omit({
  id: true,
  createdAt: true,
});

export type ActivityInsight = typeof activityInsights.$inferSelect;
export type InsertActivityInsight = z.infer<typeof insertActivityInsightSchema>;

// Analytics Tables - Admin tracking for page views, button clicks, and sessions
export const analyticsSessions = pgTable("analytics_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: text("session_id").notNull().unique(),
  userId: varchar("user_id").references(() => users.id),
  userAgent: text("user_agent"),
  ipAddress: text("ip_address"),
  referrer: text("referrer"),
  landingPage: text("landing_page"),
  country: text("country"),
  city: text("city"),
  device: text("device"),
  browser: text("browser"),
  os: text("os"),
  startedAt: timestamp("started_at").defaultNow(),
  lastActivityAt: timestamp("last_activity_at").defaultNow(),
  pageViews: integer("page_views").default(0),
  totalEvents: integer("total_events").default(0),
});

export const analyticsPageViews = pgTable("analytics_page_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: text("session_id").notNull(),
  userId: varchar("user_id").references(() => users.id),
  path: text("path").notNull(),
  title: text("title"),
  referrer: text("referrer"),
  duration: integer("duration"),
  scrollDepth: integer("scroll_depth"),
  viewedAt: timestamp("viewed_at").defaultNow(),
});

export const analyticsEvents = pgTable("analytics_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: text("session_id").notNull(),
  userId: varchar("user_id").references(() => users.id),
  eventType: text("event_type").notNull(),
  eventCategory: text("event_category"),
  elementId: text("element_id"),
  elementText: text("element_text"),
  elementPath: text("element_path"),
  path: text("path"),
  metadata: jsonb("metadata").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertAnalyticsSessionSchema = createInsertSchema(analyticsSessions).omit({
  id: true,
});

export const insertAnalyticsPageViewSchema = createInsertSchema(analyticsPageViews).omit({
  id: true,
});

export const insertAnalyticsEventSchema = createInsertSchema(analyticsEvents).omit({
  id: true,
});

export type AnalyticsSession = typeof analyticsSessions.$inferSelect;
export type AnalyticsPageView = typeof analyticsPageViews.$inferSelect;
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type InsertAnalyticsSession = z.infer<typeof insertAnalyticsSessionSchema>;
export type InsertAnalyticsPageView = z.infer<typeof insertAnalyticsPageViewSchema>;
export type InsertAnalyticsEvent = z.infer<typeof insertAnalyticsEventSchema>;

// Autodesk Career Signals table - stores extracted career features from Autodesk data
export const autodeskCareerSignals = pgTable("autodesk_career_signals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  syncedAt: timestamp("synced_at").defaultNow(),
  hubsCount: integer("hubs_count").default(0),
  projectsCount: integer("projects_count").default(0),
  revitExperience: varchar("revit_experience", { enum: ["beginner", "intermediate", "advanced", "expert"] }),
  projectScale: varchar("project_scale", { enum: ["small", "medium", "large", "enterprise"] }),
  toolConsistency: varchar("tool_consistency", { enum: ["low", "medium", "high"] }),
  bimMaturityLevel: varchar("bim_maturity_level", { enum: ["level_1", "level_2", "level_3", "level_4", "level_5"] }),
  primaryDisciplines: text("primary_disciplines").array(),
  softwareUsed: text("software_used").array(),
  collaborationScore: real("collaboration_score"),
  projectTypes: jsonb("project_types").$type<string[]>(),
  signals: jsonb("signals").$type<{
    revit_experience: string;
    project_scale: string;
    tool_consistency: string;
    collaboration_level: string;
    bim_coordination: string;
    model_complexity: string;
    team_size_indicator: string;
    activity_frequency: string;
    software_proficiency: { software: string; level: string }[];
  }>(),
  rawMetadata: jsonb("raw_metadata").$type<{
    hubs: { id: string; name: string; region?: string }[];
    projects: { id: string; name: string; hubId: string; type?: string }[];
    userProfile?: { name?: string; email?: string; autodeskId?: string };
  }>(),
  llmAnalysis: jsonb("llm_analysis").$type<{
    bimMaturityAssessment: string;
    strengths: string[];
    developmentAreas: string[];
    recommendedRoles: string[];
    industryFit: string[];
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertAutodeskCareerSignalsSchema = createInsertSchema(autodeskCareerSignals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type AutodeskCareerSignals = typeof autodeskCareerSignals.$inferSelect;
export type InsertAutodeskCareerSignals = z.infer<typeof insertAutodeskCareerSignalsSchema>;

// Admin users table for analytics portal access
export const adminUsers = pgTable("admin_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name"),
  role: varchar("admin_role", { enum: ["super_admin", "admin", "viewer"] }).default("viewer"),
  createdAt: timestamp("created_at").defaultNow(),
  lastLoginAt: timestamp("last_login_at"),
});

export const insertAdminUserSchema = createInsertSchema(adminUsers).omit({
  id: true,
  createdAt: true,
  lastLoginAt: true,
});

export type AdminUser = typeof adminUsers.$inferSelect;
export type InsertAdminUser = z.infer<typeof insertAdminUserSchema>;

// ============================================
// SIGNAL-BASED SKILL VERIFICATION SYSTEM
// ============================================

// ========================
// NEW DOMAIN MODEL - Role-Based Skill Verification
// ========================

// Roles define target positions with market context
export const roles = pgTable("roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roleName: text("role_name").notNull(),
  industry: text("industry").notNull().default("AEC"),
  seniority: varchar("seniority", { 
    enum: ["junior", "mid", "senior", "lead", "principal"] 
  }).notNull(),
  market: varchar("market", { 
    enum: ["mena", "gcc", "europe", "north_america", "asia_pacific", "global"] 
  }).notNull().default("mena"),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Role-Skill mapping with relevance weights
export const roleSkills = pgTable("role_skills", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roleId: varchar("role_id").references(() => roles.id).notNull(),
  skillId: varchar("skill_id").references(() => skills.id).notNull(),
  relevanceWeight: real("relevance_weight").notNull().default(1.0),
  isRequired: boolean("is_required").default(false),
  minimumConfidence: real("minimum_confidence").default(0.6),
  createdAt: timestamp("created_at").defaultNow(),
});

// Cultural traits for behavioral assessment
export const culturalTraits = pgTable("cultural_traits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traitName: text("trait_name").notNull(),
  description: text("description"),
  category: varchar("category", { 
    enum: ["work_style", "communication", "collaboration", "leadership", "adaptability"] 
  }).notNull(),
  assessmentMethod: varchar("assessment_method", { 
    enum: ["likert", "ranking", "scenario", "preference"] 
  }).notNull().default("likert"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Role-Cultural Trait mapping for role-based cultural fit
export const roleCulturalFit = pgTable("role_cultural_fit", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roleId: varchar("role_id").references(() => roles.id).notNull(),
  traitId: varchar("trait_id").references(() => culturalTraits.id).notNull(),
  idealScore: real("ideal_score").notNull().default(0.7),
  weight: real("weight").notNull().default(1.0),
  createdAt: timestamp("created_at").defaultNow(),
});

// User cultural trait scores
export const userCulturalScores = pgTable("user_cultural_scores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  traitId: varchar("trait_id").references(() => culturalTraits.id).notNull(),
  score: real("score").notNull(),
  responses: jsonb("responses").$type<{
    questionId: string;
    response: string | number;
    timestamp: string;
  }[]>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const skills = pgTable("skills", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  skillName: text("skill_name").notNull(),
  category: varchar("category", { 
    enum: ["technical", "coordination", "design", "management", "software", "domain"] 
  }).notNull(),
  description: text("description"),
  industry: text("industry").default("AEC"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const skillScenarios = pgTable("skill_scenarios", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  skillId: varchar("skill_id").references(() => skills.id).notNull(),
  roleId: varchar("role_id").references(() => roles.id),
  market: varchar("market", { 
    enum: ["mena", "gcc", "europe", "north_america", "asia_pacific", "global"] 
  }).default("global"),
  scenarioText: text("scenario_text").notNull(),
  scenarioContext: text("scenario_context"),
  options: jsonb("options").$type<{
    id: string;
    text: string;
    score: number;
    explanation?: string;
    tradeoffs?: string[];
  }[]>().notNull(),
  timeLimitSeconds: integer("time_limit_seconds").default(120),
  difficulty: varchar("difficulty", { enum: ["beginner", "intermediate", "advanced"] }).default("intermediate"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const skillSignals = pgTable("skill_signals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  skillId: varchar("skill_id").references(() => skills.id).notNull(),
  roleId: varchar("role_id").references(() => roles.id),
  signalType: varchar("signal_type", { 
    enum: ["scenario", "evidence", "self_report", "behavioral", "market_calibration"] 
  }).notNull(),
  inputData: jsonb("input_data").$type<{
    // Scenario-based signals
    scenarioId?: string;
    selectedOptionId?: string;
    responseText?: string;
    // Evidence signals
    evidenceType?: string;
    evidenceDescription?: string;
    evidenceUrl?: string;
    fileMetadata?: { filename: string; size: number; type: string };
    // Self-report signals
    yearsExperience?: string;
    toolsUsed?: string[];
    projectCount?: number;
    responsibilities?: string[];
    // Behavioral/cultural signals
    traitId?: string;
    likertResponse?: number;
    rankingResponse?: string[];
    preferenceResponse?: string;
    // Market calibration signals
    marketContext?: string;
    regulatoryKnowledge?: string[];
    regionalStandards?: string[];
    constraintAwareness?: string;
  }>(),
  score: real("score").notNull(),
  confidenceScore: real("confidence_score"),
  metadata: jsonb("metadata").$type<{
    responseTimeMs?: number;
    attemptNumber?: number;
    deviceType?: string;
    market?: string;
    roleContext?: string;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const skillScores = pgTable("skill_scores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  skillId: varchar("skill_id").references(() => skills.id).notNull(),
  roleId: varchar("role_id").references(() => roles.id),
  confidenceScore: real("confidence_score").notNull(),
  signalBreakdown: jsonb("signal_breakdown").$type<{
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
  }>(),
  evidenceCoverage: real("evidence_coverage"),
  riskFlags: jsonb("risk_flags").$type<string[]>(),
  verificationStatus: varchar("verification_status", { 
    enum: ["pending", "in_progress", "verified", "expired"] 
  }).default("pending"),
  lastVerifiedAt: timestamp("last_verified_at"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const skillBenchmarks = pgTable("skill_benchmarks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roleName: text("role_name").notNull(),
  skillId: varchar("skill_id").references(() => skills.id).notNull(),
  minimumScore: real("minimum_score").notNull(),
  targetScore: real("target_score").notNull(),
  weight: real("weight").default(1.0),
  isRequired: boolean("is_required").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertSkillSchema = createInsertSchema(skills).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSkillScenarioSchema = createInsertSchema(skillScenarios).omit({
  id: true,
  createdAt: true,
});

export const insertSkillSignalSchema = createInsertSchema(skillSignals).omit({
  id: true,
  createdAt: true,
});

export const insertSkillScoreSchema = createInsertSchema(skillScores).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSkillBenchmarkSchema = createInsertSchema(skillBenchmarks).omit({
  id: true,
  createdAt: true,
});

// New domain model insert schemas
export const insertRoleSchema = createInsertSchema(roles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertRoleSkillSchema = createInsertSchema(roleSkills).omit({
  id: true,
  createdAt: true,
});

export const insertCulturalTraitSchema = createInsertSchema(culturalTraits).omit({
  id: true,
  createdAt: true,
});

export const insertRoleCulturalFitSchema = createInsertSchema(roleCulturalFit).omit({
  id: true,
  createdAt: true,
});

export const insertUserCulturalScoreSchema = createInsertSchema(userCulturalScores).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Existing skill types
export type Skill = typeof skills.$inferSelect;
export type InsertSkill = z.infer<typeof insertSkillSchema>;
export type SkillScenario = typeof skillScenarios.$inferSelect;
export type InsertSkillScenario = z.infer<typeof insertSkillScenarioSchema>;
export type SkillSignal = typeof skillSignals.$inferSelect;
export type InsertSkillSignal = z.infer<typeof insertSkillSignalSchema>;
export type SkillScore = typeof skillScores.$inferSelect;
export type InsertSkillScore = z.infer<typeof insertSkillScoreSchema>;
export type SkillBenchmark = typeof skillBenchmarks.$inferSelect;
export type InsertSkillBenchmark = z.infer<typeof insertSkillBenchmarkSchema>;

// New domain model types
export type Role = typeof roles.$inferSelect;
export type InsertRole = z.infer<typeof insertRoleSchema>;
export type RoleSkill = typeof roleSkills.$inferSelect;
export type InsertRoleSkill = z.infer<typeof insertRoleSkillSchema>;
export type CulturalTrait = typeof culturalTraits.$inferSelect;
export type InsertCulturalTrait = z.infer<typeof insertCulturalTraitSchema>;
export type RoleCulturalFit = typeof roleCulturalFit.$inferSelect;
export type InsertRoleCulturalFit = z.infer<typeof insertRoleCulturalFitSchema>;
export type UserCulturalScore = typeof userCulturalScores.$inferSelect;
export type InsertUserCulturalScore = z.infer<typeof insertUserCulturalScoreSchema>;

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type TalentData = typeof talentData.$inferSelect;
export type EmployerData = typeof employerData.$inferSelect;
export type AssessmentSession = typeof assessmentSessions.$inferSelect;
export type JobPosting = typeof jobPostings.$inferSelect;
export type SyncEvent = typeof syncEvents.$inferSelect;
export type AiMatchResult = typeof aiMatchResults.$inferSelect;
export type SkillGapAnalysisRecord = typeof skillGapAnalysis.$inferSelect;
export type PipelineCandidate = typeof pipelineCandidates.$inferSelect;
export type EmployerTeamMember = typeof employerTeam.$inferSelect;
export type CompanyProfile = typeof companyProfile.$inferSelect;
export type InterviewQuestion = typeof interviewQuestions.$inferSelect;
export type CulturalAssessment = typeof culturalAssessments.$inferSelect;
export type InsertCulturalAssessment = z.infer<typeof insertCulturalAssessmentSchema>;
