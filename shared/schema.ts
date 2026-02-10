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

// ============================================================================
// DALEEL.AI V2 - INDUSTRY-AGNOSTIC CAREER DIGITAL TWIN PLATFORM
// ============================================================================

// Supported industries for the platform
export const SUPPORTED_INDUSTRIES = [
  "aec", "technology", "finance", "healthcare", "operations", 
  "manufacturing", "retail", "energy", "consulting", "legal", "education", "other"
] as const;

export const SUPPORTED_MARKETS = [
  "egypt", "gcc", "mena", "europe", "north_america", "asia_pacific", "global"
] as const;

// Career Digital Twin (CDT) - Core talent profile
export const cdtProfiles = pgTable("cdt_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  
  // Role & Industry Context
  currentRole: text("current_role"),
  targetRole: text("target_role"),
  industry: varchar("industry", { enum: SUPPORTED_INDUSTRIES }).notNull().default("other"),
  secondaryIndustries: text("secondary_industries").array(),
  market: varchar("market", { enum: SUPPORTED_MARKETS }).default("global"),
  seniorityLevel: varchar("seniority_level", { 
    enum: ["entry", "junior", "mid", "senior", "lead", "principal", "executive"] 
  }),
  
  // Professional Context
  totalExperienceYears: integer("total_experience_years"),
  industryExperienceYears: integer("industry_experience_years"),
  currentCompany: text("current_company"),
  
  // Work Style & Culture Signals
  workStyleProfile: jsonb("work_style_profile").$type<{
    autonomyPreference: number; // 0-1 scale
    collaborationStyle: "independent" | "team_oriented" | "hybrid";
    communicationStyle: "direct" | "diplomatic" | "analytical";
    decisionMakingStyle: "data_driven" | "intuitive" | "consensus";
    workPace: "fast" | "measured" | "flexible";
    feedbackPreference: "frequent" | "milestone" | "minimal";
  }>(),
  
  // Constraints & Availability
  constraints: jsonb("constraints").$type<{
    locationPreferences: string[];
    workModePreference: "remote" | "hybrid" | "onsite" | "flexible";
    salaryExpectation: { min: number; max: number; currency: string };
    noticePeriod: string;
    travelWillingness: "none" | "occasional" | "frequent" | "extensive";
    relocationOpen: boolean;
    visaRequired: boolean;
    startDate: string;
  }>(),
  
  // Career Intent
  intent: jsonb("intent").$type<{
    activelyLooking: boolean;
    openToOpportunities: boolean;
    motivations: string[];
    dealbreakers: string[];
    idealCompanySize: "startup" | "scaleup" | "enterprise" | "any";
    idealCulture: string[];
  }>(),
  
  // Completeness tracking
  completenessScore: real("completeness_score").default(0),
  lastUpdated: timestamp("last_updated").defaultNow(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// CDT Skill Signals - Evidence-based skill verification records
export const cdtSkillSignals = pgTable("cdt_skill_signals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cdtProfileId: varchar("cdt_profile_id").references(() => cdtProfiles.id).notNull(),
  
  skillName: text("skill_name").notNull(),
  skillCategory: varchar("skill_category", { 
    enum: ["technical", "domain", "tool", "soft", "leadership", "process"] 
  }).notNull(),
  
  // Verification source
  signalType: varchar("signal_type", { 
    enum: ["case_simulation", "artifact_upload", "external_link", "tool_output", "self_report", "behavioral"] 
  }).notNull(),
  
  // Evidence data
  evidenceData: jsonb("evidence_data").$type<{
    // Case simulation
    caseId?: string;
    responseText?: string;
    responseQuality?: number;
    // Artifact
    fileUrl?: string;
    fileType?: string;
    fileDescription?: string;
    // External link
    linkUrl?: string;
    linkType?: "github" | "behance" | "dribbble" | "linkedin" | "portfolio" | "other";
    linkDescription?: string;
    // Tool output
    toolName?: string;
    outputDescription?: string;
    outputUrl?: string;
    // Self-report
    yearsExperience?: number;
    projectCount?: number;
    lastUsed?: string;
  }>(),
  
  // Scoring
  rawScore: real("raw_score"), // 0-1
  confidenceLevel: varchar("confidence_level", { 
    enum: ["low", "medium", "high", "verified"] 
  }),
  evaluationNotes: text("evaluation_notes"),
  
  // Metadata
  verifiedAt: timestamp("verified_at"),
  expiresAt: timestamp("expires_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Employer Digital Twin (EDT) - Company & role context
export const edtProfiles = pgTable("edt_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employerId: varchar("employer_id").references(() => users.id).notNull().unique(),
  
  // Company Context
  companyName: text("company_name").notNull(),
  industry: varchar("industry", { enum: SUPPORTED_INDUSTRIES }).notNull(),
  companySize: varchar("company_size", { 
    enum: ["startup_1_10", "small_11_50", "medium_51_200", "large_201_1000", "enterprise_1000plus"] 
  }),
  companyStage: varchar("company_stage", { 
    enum: ["early", "growth", "mature", "established"] 
  }),
  markets: text("markets").array(),
  headquarters: text("headquarters"),
  
  // Cultural Environment
  cultureProfile: jsonb("culture_profile").$type<{
    workStyle: "fast_paced" | "structured" | "flexible" | "collaborative";
    decisionMaking: "top_down" | "consensus" | "distributed" | "data_driven";
    communicationStyle: "formal" | "informal" | "mixed";
    innovationFocus: "cutting_edge" | "pragmatic" | "conservative";
    workLifeBalance: "demanding" | "balanced" | "flexible";
    hierarchyLevel: "flat" | "moderate" | "traditional";
    values: string[];
  }>(),
  
  // Team Context
  teamDynamics: jsonb("team_dynamics").$type<{
    averageTeamSize: number;
    crossFunctional: boolean;
    remoteDistribution: "fully_remote" | "hybrid" | "office_first";
    internationalTeams: boolean;
  }>(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// EDT Role Realities - Actual job requirements (not marketing JD)
export const edtRoleRealities = pgTable("edt_role_realities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  edtProfileId: varchar("edt_profile_id").references(() => edtProfiles.id).notNull(),
  
  // Role basics
  roleTitle: text("role_title").notNull(),
  department: text("department"),
  seniorityLevel: varchar("seniority_level", { 
    enum: ["entry", "junior", "mid", "senior", "lead", "principal", "executive"] 
  }).notNull(),
  
  // Real responsibilities (not JD fluff)
  primaryResponsibilities: text("primary_responsibilities").array(),
  secondaryResponsibilities: text("secondary_responsibilities").array(),
  
  // Skill requirements with priorities
  skillRequirements: jsonb("skill_requirements").$type<{
    skill: string;
    priority: "must_have" | "nice_to_have" | "bonus";
    minimumLevel: "beginner" | "intermediate" | "advanced" | "expert";
    context: string;
  }[]>(),
  
  // Performance expectations
  performanceExpectations: jsonb("performance_expectations").$type<{
    first30Days: string[];
    first90Days: string[];
    first6Months: string[];
    successMetrics: string[];
  }>(),
  
  // Reality check
  challenges: text("challenges").array(), // Honest challenges in the role
  teamDynamics: text("team_dynamics"),
  reportingStructure: text("reporting_structure"),
  growthPath: text("growth_path"),
  
  // Compensation reality
  compensationRange: jsonb("compensation_range").$type<{
    min: number;
    max: number;
    currency: string;
    includes: string[]; // bonus, equity, etc.
  }>(),
  
  // Work setup
  workMode: varchar("work_mode", { enum: ["remote", "hybrid", "onsite"] }),
  location: text("location"),
  travelRequired: varchar("travel_required", { enum: ["none", "occasional", "frequent", "extensive"] }),
  
  status: varchar("status", { enum: ["draft", "active", "paused", "closed"] }).default("draft"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Dynamic Skill Maps - Generated per role/industry/market
export const skillMaps = pgTable("skill_maps", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Generation context
  role: text("role").notNull(),
  industry: varchar("industry", { enum: SUPPORTED_INDUSTRIES }).notNull(),
  market: varchar("market", { enum: SUPPORTED_MARKETS }).default("global"),
  seniorityLevel: varchar("seniority_level", { 
    enum: ["entry", "junior", "mid", "senior", "lead", "principal", "executive"] 
  }),
  
  // Generated skill verification map
  skills: jsonb("skills").$type<{
    skillName: string;
    category: "technical" | "domain" | "tool" | "soft" | "leadership" | "process";
    importance: "critical" | "important" | "nice_to_have";
    verificationMethods: ("case_simulation" | "artifact_upload" | "tool_output" | "structured_response" | "external_link")[];
    expectedOutputTypes: ("short_text" | "long_text" | "file_upload" | "spreadsheet" | "design_file" | "code" | "link")[];
    evaluationCriteria: string[];
    timeEstimateMinutes: number;
  }[]>().notNull(),
  
  // Generation metadata
  generatedBy: varchar("generated_by", { enum: ["llm", "manual", "hybrid"] }).default("llm"),
  version: integer("version").default(1),
  isActive: boolean("is_active").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Case Simulations - Generated realistic scenarios
export const caseSimulations = pgTable("case_simulations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  skillMapId: varchar("skill_map_id").references(() => skillMaps.id),
  
  // Context
  role: text("role").notNull(),
  industry: varchar("industry", { enum: SUPPORTED_INDUSTRIES }).notNull(),
  seniorityLevel: varchar("seniority_level", { 
    enum: ["entry", "junior", "mid", "senior", "lead", "principal", "executive"] 
  }).notNull(),
  targetSkills: text("target_skills").array().notNull(),
  
  // Scenario content
  title: text("title").notNull(),
  scenarioText: text("scenario_text").notNull(), // The 5-10 min readable scenario
  context: text("context"), // Additional background
  deliverables: text("deliverables").array(), // What's expected from the response
  
  // Evaluation
  evaluationRubric: jsonb("evaluation_rubric").$type<{
    criteria: string;
    weight: number;
    scoringGuide: { score: number; description: string }[];
  }[]>(),
  
  // Input requirements
  expectedInputTypes: varchar("expected_input_types", { 
    enum: ["text", "file", "link", "mixed"] 
  }).array().notNull(),
  timeEstimateMinutes: integer("time_estimate_minutes").default(10),
  
  // Metadata
  difficulty: varchar("difficulty", { enum: ["beginner", "intermediate", "advanced"] }).default("intermediate"),
  generatedBy: varchar("generated_by", { enum: ["llm", "manual"] }).default("llm"),
  isActive: boolean("is_active").default(true),
  usageCount: integer("usage_count").default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Evidence Artifacts - Uploaded/linked verification materials
export const evidenceArtifacts = pgTable("evidence_artifacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  cdtProfileId: varchar("cdt_profile_id").references(() => cdtProfiles.id),
  caseSimulationId: varchar("case_simulation_id").references(() => caseSimulations.id),
  
  // Artifact type
  artifactType: varchar("artifact_type", { 
    enum: ["file_upload", "external_link", "text_response", "tool_output"] 
  }).notNull(),
  
  // File data (for uploads)
  fileUrl: text("file_url"),
  fileName: text("file_name"),
  fileType: text("file_type"),
  fileSize: integer("file_size"),
  
  // Link data (for external references)
  externalUrl: text("external_url"),
  linkType: varchar("link_type", { 
    enum: ["github", "behance", "dribbble", "linkedin", "portfolio", "drive", "other"] 
  }),
  
  // Text response data
  textResponse: text("text_response"),
  
  // Associated skills being verified
  targetSkills: text("target_skills").array(),
  
  // User context
  description: text("description"),
  
  // Processing status
  status: varchar("status", { 
    enum: ["pending", "processing", "evaluated", "rejected"] 
  }).default("pending"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Evaluation Results - Scoring from evidence/case responses
export const evaluationResults = pgTable("evaluation_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  evidenceArtifactId: varchar("evidence_artifact_id").references(() => evidenceArtifacts.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  
  // Evaluated skills
  skillName: text("skill_name").notNull(),
  
  // Scores
  overallScore: real("overall_score").notNull(), // 0-1
  criteriaScores: jsonb("criteria_scores").$type<{
    criterion: string;
    score: number;
    feedback: string;
  }[]>(),
  
  // Evaluation details
  strengths: text("strengths").array(),
  improvements: text("improvements").array(),
  evaluationNotes: text("evaluation_notes"),
  
  // Confidence
  confidenceLevel: varchar("confidence_level", { 
    enum: ["low", "medium", "high"] 
  }),
  
  // Evaluation method
  evaluatedBy: varchar("evaluated_by", { 
    enum: ["rules", "embeddings", "llm", "hybrid", "manual"] 
  }).default("hybrid"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Match Results V2 - Deterministic matching between CDT and EDT
export const matchResultsV2 = pgTable("match_results_v2", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cdtProfileId: varchar("cdt_profile_id").references(() => cdtProfiles.id).notNull(),
  edtRoleRealityId: varchar("edt_role_reality_id").references(() => edtRoleRealities.id).notNull(),
  
  // Overall match
  overallMatchScore: real("overall_match_score").notNull(), // 0-1
  matchTier: varchar("match_tier", { 
    enum: ["excellent", "strong", "good", "fair", "weak"] 
  }).notNull(),
  
  // Breakdown by dimension
  skillMatchScore: real("skill_match_score").notNull(),
  experienceMatchScore: real("experience_match_score").notNull(),
  cultureMatchScore: real("culture_match_score").notNull(),
  constraintMatchScore: real("constraint_match_score").notNull(),
  
  // Detailed breakdown
  skillBreakdown: jsonb("skill_breakdown").$type<{
    skill: string;
    required: boolean;
    talentLevel: number;
    requiredLevel: number;
    gap: number;
  }[]>(),
  
  // Risk indicators
  riskFactors: text("risk_factors").array(),
  dealbreakers: text("dealbreakers").array(),
  
  // Positive signals
  strengthSignals: text("strength_signals").array(),
  
  // Matching weights used
  weightConfig: jsonb("weight_config").$type<{
    skillWeight: number;
    experienceWeight: number;
    cultureWeight: number;
    constraintWeight: number;
  }>(),
  
  // Status
  status: varchar("status", { 
    enum: ["calculated", "reviewed", "shortlisted", "rejected", "archived"] 
  }).default("calculated"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ============================================================================
// V2 INSERT SCHEMAS
// ============================================================================

export const insertCdtProfileSchema = createInsertSchema(cdtProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCdtSkillSignalSchema = createInsertSchema(cdtSkillSignals).omit({
  id: true,
  createdAt: true,
});

export const insertEdtProfileSchema = createInsertSchema(edtProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEdtRoleRealitySchema = createInsertSchema(edtRoleRealities).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSkillMapSchema = createInsertSchema(skillMaps).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCaseSimulationSchema = createInsertSchema(caseSimulations).omit({
  id: true,
  createdAt: true,
});

export const insertEvidenceArtifactSchema = createInsertSchema(evidenceArtifacts).omit({
  id: true,
  createdAt: true,
});

export const insertEvaluationResultSchema = createInsertSchema(evaluationResults).omit({
  id: true,
  createdAt: true,
});

export const insertMatchResultV2Schema = createInsertSchema(matchResultsV2).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// ============================================================================
// V3 - AEC CANDIDATE INTAKE & SCREENING ENGINE
// ============================================================================

export const campaigns = pgTable("campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employerId: varchar("employer_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  discipline: varchar("discipline", { enum: ["mep", "bim", "civil", "architectural", "structural", "electrical", "mechanical", "plumbing", "fire_protection", "sustainability", "project_management", "other"] }).notNull(),
  experienceMin: integer("experience_min"),
  experienceMax: integer("experience_max"),
  location: text("location"),
  description: text("description"),
  requiredTools: text("required_tools").array(),
  projectTypes: text("project_types").array(),
  scenarioQuestion: text("scenario_question"),
  status: varchar("status", { enum: ["active", "paused", "closed"] }).notNull().default("active"),
  candidateCount: integer("candidate_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const candidates = pgTable("candidates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").references(() => campaigns.id).notNull(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  cvFileUrl: text("cv_file_url"),
  parsedCv: jsonb("parsed_cv").$type<{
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
    projectHistory?: Array<{
      name?: string;
      role?: string;
      year?: number;
      tools?: string[];
    }>;
  }>(),
  confirmedData: jsonb("confirmed_data").$type<{
    fullName?: string;
    graduationYear?: number;
    university?: string;
    discipline?: string;
    generalGrade?: string;
    lastEmployer?: string;
    lastPosition?: string;
  }>(),
  intakeResponses: jsonb("intake_responses").$type<{
    yearsExperience?: number;
    currentRole?: string;
    toolsUsed?: string[];
    projectTypes?: string[];
    scenarioAnswer?: string;
  }>(),
  layer1Scores: jsonb("layer1_scores").$type<{
    overall: number;
    cvConsistency: number;
    roleRelevance: number;
    experienceAlignment: number;
    skillConfidence: string;
    flags: string[];
  }>(),
  layer2Assessment: jsonb("layer2_assessment").$type<{
    scenarios: Array<{
      question: string;
      answer: string;
      score: number;
    }>;
    report: {
      strengths: string[];
      weaknesses: string[];
      interviewFocusAreas: string[];
      redFlags: string[];
    };
    overallScore: number;
    completedAt: string;
  }>(),
  status: varchar("status", { enum: ["applied", "screened", "shortlisted", "advanced", "rejected"] }).notNull().default("applied"),
  employerNotes: text("employer_notes"),
  submittedAt: timestamp("submitted_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCampaignSchema = createInsertSchema(campaigns).omit({
  id: true,
  candidateCount: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCandidateSchema = createInsertSchema(candidates).omit({
  id: true,
  submittedAt: true,
  updatedAt: true,
});

export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type Candidate = typeof candidates.$inferSelect;
export type InsertCandidate = z.infer<typeof insertCandidateSchema>;

// ============================================================================
// V2 TYPES (Legacy)
// ============================================================================

export type CdtProfile = typeof cdtProfiles.$inferSelect;
export type InsertCdtProfile = z.infer<typeof insertCdtProfileSchema>;
export type CdtSkillSignal = typeof cdtSkillSignals.$inferSelect;
export type InsertCdtSkillSignal = z.infer<typeof insertCdtSkillSignalSchema>;
export type EdtProfile = typeof edtProfiles.$inferSelect;
export type InsertEdtProfile = z.infer<typeof insertEdtProfileSchema>;
export type EdtRoleReality = typeof edtRoleRealities.$inferSelect;
export type InsertEdtRoleReality = z.infer<typeof insertEdtRoleRealitySchema>;
export type SkillMap = typeof skillMaps.$inferSelect;
export type InsertSkillMap = z.infer<typeof insertSkillMapSchema>;
export type CaseSimulation = typeof caseSimulations.$inferSelect;
export type InsertCaseSimulation = z.infer<typeof insertCaseSimulationSchema>;
export type EvidenceArtifact = typeof evidenceArtifacts.$inferSelect;
export type InsertEvidenceArtifact = z.infer<typeof insertEvidenceArtifactSchema>;
export type EvaluationResult = typeof evaluationResults.$inferSelect;
export type InsertEvaluationResult = z.infer<typeof insertEvaluationResultSchema>;
export type MatchResultV2 = typeof matchResultsV2.$inferSelect;
export type InsertMatchResultV2 = z.infer<typeof insertMatchResultV2Schema>;
