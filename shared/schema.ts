import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb, boolean } from "drizzle-orm/pg-core";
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
  requiredExperience: integer("required_experience"),
  requiredSkills: text("required_skills").array(),
  status: varchar("status", { enum: ["active", "closed"] }).notNull().default("active"),
  candidatesRevealed: boolean("candidates_revealed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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
