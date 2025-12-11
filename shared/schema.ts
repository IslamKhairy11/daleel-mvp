import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: varchar("role", { enum: ["talent", "employer"] }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const profiles = pgTable("profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  fullName: text("full_name"),
  location: text("location"),
  email: text("email"),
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
  password: true,
  role: true,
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
