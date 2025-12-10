import { z } from "zod";

export const identitySchema = z.object({
  full_name: z.string().optional(),
  nationality: z.string().optional(),
  location: z.string().optional(),
  preferred_countries: z.array(z.string()).optional(),
  date_of_birth: z.string().optional(),
  languages: z.array(z.object({
    language: z.string(),
    proficiency: z.enum(["native", "fluent", "professional", "basic"]),
  })).optional(),
  contact: z.object({
    email: z.string().email().optional(),
    phone: z.string().optional(),
    linkedin: z.string().optional(),
    github: z.string().optional(),
    portfolio: z.string().optional(),
  }).optional(),
  professional_headline: z.string().optional(),
  bio: z.string().optional(),
});

export const careerGoalsSchema = z.object({
  short_term: z.array(z.string()).optional(),
  long_term: z.array(z.string()).optional(),
  target_roles: z.array(z.string()).optional(),
  target_industries: z.array(z.string()).optional(),
  target_companies: z.array(z.string()).optional(),
  salary_expectation: z.object({
    min: z.number().optional(),
    max: z.number().optional(),
    currency: z.string().optional(),
  }).optional(),
  work_mode_preference: z.enum(["remote", "hybrid", "onsite", "flexible"]).optional(),
  relocation_willingness: z.boolean().optional(),
  timeline: z.string().optional(),
});

export const skillSchema = z.object({
  name: z.string(),
  category: z.string().optional(),
  proficiency_level: z.number().min(1).max(10).optional(),
  years_of_experience: z.number().optional(),
  verified: z.boolean().optional(),
  verification_source: z.string().optional(),
  last_used: z.string().optional(),
  endorsements: z.number().optional(),
});

export const skillsSchema = z.object({
  technical_skills: z.array(skillSchema).optional(),
  soft_skills: z.array(skillSchema).optional(),
  tools: z.array(skillSchema).optional(),
  certifications_skills: z.array(z.string()).optional(),
  skill_gaps: z.array(z.string()).optional(),
  recommended_skills: z.array(z.string()).optional(),
});

export const experienceItemSchema = z.object({
  id: z.string().optional(),
  company: z.string(),
  title: z.string(),
  location: z.string().optional(),
  start_date: z.string(),
  end_date: z.string().optional(),
  is_current: z.boolean().optional(),
  description: z.string().optional(),
  achievements: z.array(z.string()).optional(),
  skills_used: z.array(z.string()).optional(),
  projects: z.array(z.string()).optional(),
  verified: z.boolean().optional(),
});

export const experienceSchema = z.object({
  work_history: z.array(experienceItemSchema).optional(),
  total_years: z.number().optional(),
  industries: z.array(z.string()).optional(),
  roles_held: z.array(z.string()).optional(),
  career_progression: z.string().optional(),
});

export const projectSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  description: z.string().optional(),
  role: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  status: z.enum(["completed", "in_progress", "planned"]).optional(),
  technologies: z.array(z.string()).optional(),
  tools_used: z.array(z.string()).optional(),
  team_size: z.number().optional(),
  budget: z.string().optional(),
  outcomes: z.array(z.string()).optional(),
  links: z.array(z.object({
    type: z.string(),
    url: z.string(),
  })).optional(),
  verified: z.boolean().optional(),
  source: z.string().optional(),
});

export const projectsSchema = z.object({
  items: z.array(projectSchema).optional(),
  total_count: z.number().optional(),
  featured: z.array(z.string()).optional(),
});

export const educationItemSchema = z.object({
  id: z.string().optional(),
  institution: z.string(),
  degree: z.string().optional(),
  field_of_study: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  grade: z.string().optional(),
  achievements: z.array(z.string()).optional(),
  verified: z.boolean().optional(),
});

export const educationSchema = z.object({
  items: z.array(educationItemSchema).optional(),
  highest_degree: z.string().optional(),
});

export const certificationSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  issuer: z.string().optional(),
  issue_date: z.string().optional(),
  expiry_date: z.string().optional(),
  credential_id: z.string().optional(),
  credential_url: z.string().optional(),
  verified: z.boolean().optional(),
  verification_method: z.string().optional(),
  skills: z.array(z.string()).optional(),
});

export const certificationsSchema = z.object({
  items: z.array(certificationSchema).optional(),
  total_count: z.number().optional(),
});

export const performanceMetricsSchema = z.object({
  readiness_score: z.number().min(0).max(100).optional(),
  profile_completeness: z.number().min(0).max(100).optional(),
  skill_verification_rate: z.number().min(0).max(100).optional(),
  assessment_scores: z.record(z.number()).optional(),
  engagement_score: z.number().optional(),
  response_rate: z.number().optional(),
  interview_success_rate: z.number().optional(),
  project_completion_rate: z.number().optional(),
  learning_velocity: z.number().optional(),
});

export const behavioralSignalsSchema = z.object({
  communication_style: z.string().optional(),
  work_style: z.string().optional(),
  leadership_style: z.string().optional(),
  collaboration_preference: z.string().optional(),
  decision_making_style: z.string().optional(),
  stress_response: z.string().optional(),
  feedback_receptivity: z.number().optional(),
  initiative_score: z.number().optional(),
  reliability_score: z.number().optional(),
  personality_type: z.string().optional(),
  big_five: z.object({
    openness: z.number().optional(),
    conscientiousness: z.number().optional(),
    extraversion: z.number().optional(),
    agreeableness: z.number().optional(),
    neuroticism: z.number().optional(),
  }).optional(),
});

export const learningActivitySchema = z.object({
  courses_completed: z.array(z.object({
    id: z.string().optional(),
    name: z.string(),
    provider: z.string().optional(),
    completion_date: z.string().optional(),
    skills_gained: z.array(z.string()).optional(),
    certificate_url: z.string().optional(),
  })).optional(),
  courses_in_progress: z.array(z.object({
    id: z.string().optional(),
    name: z.string(),
    provider: z.string().optional(),
    progress: z.number().optional(),
    estimated_completion: z.string().optional(),
  })).optional(),
  learning_hours_monthly: z.number().optional(),
  preferred_learning_style: z.string().optional(),
  learning_streak: z.number().optional(),
  topics_of_interest: z.array(z.string()).optional(),
});

export const workPatternsSchema = z.object({
  average_hours_weekly: z.number().optional(),
  peak_productivity_hours: z.array(z.string()).optional(),
  meeting_frequency: z.string().optional(),
  focus_time_preference: z.string().optional(),
  collaboration_hours: z.number().optional(),
  deep_work_blocks: z.number().optional(),
  task_completion_velocity: z.number().optional(),
  project_types_preferred: z.array(z.string()).optional(),
  tools_usage: z.record(z.number()).optional(),
});

export const culturalFitSchema = z.object({
  archetype: z.enum(["innovator", "collaborator", "analyst", "driver", "supporter"]).optional(),
  values: z.array(z.string()).optional(),
  work_environment_preference: z.string().optional(),
  team_size_preference: z.string().optional(),
  management_style_preference: z.string().optional(),
  company_culture_fit: z.record(z.number()).optional(),
  diversity_appreciation: z.number().optional(),
  change_adaptability: z.number().optional(),
  conflict_resolution_style: z.string().optional(),
});

export const preferencesSchema = z.object({
  job_alerts: z.boolean().optional(),
  visibility: z.enum(["public", "private", "employers_only"]).optional(),
  notification_preferences: z.object({
    email: z.boolean().optional(),
    push: z.boolean().optional(),
    sms: z.boolean().optional(),
  }).optional(),
  data_sharing: z.object({
    linkedin: z.boolean().optional(),
    github: z.boolean().optional(),
    calendar: z.boolean().optional(),
    learning_platforms: z.boolean().optional(),
  }).optional(),
  matching_preferences: z.object({
    min_match_score: z.number().optional(),
    exclude_industries: z.array(z.string()).optional(),
    exclude_companies: z.array(z.string()).optional(),
  }).optional(),
});

export const llmEmbeddingsSchema = z.object({
  profile_embedding: z.array(z.number()).optional(),
  skills_embedding: z.array(z.number()).optional(),
  experience_embedding: z.array(z.number()).optional(),
  last_generated: z.string().optional(),
  model_version: z.string().optional(),
});

export const integrationStatusSchema = z.object({
  connected: z.boolean(),
  last_sync: z.string().optional(),
  status: z.enum(["active", "pending", "error", "disconnected"]),
  error_message: z.string().optional(),
  data_count: z.number().optional(),
});

export const realTimeDataSchema = z.object({
  integrations: z.object({
    linkedin: integrationStatusSchema.optional(),
    github: integrationStatusSchema.optional(),
    autodesk: integrationStatusSchema.optional(),
    google_calendar: integrationStatusSchema.optional(),
    coursera: integrationStatusSchema.optional(),
    udemy: integrationStatusSchema.optional(),
  }).optional(),
  last_activity: z.string().optional(),
  pending_tasks: z.array(z.object({
    id: z.string(),
    type: z.string(),
    title: z.string(),
    priority: z.enum(["low", "medium", "high"]),
    due_date: z.string().optional(),
    status: z.enum(["pending", "in_progress", "completed"]),
  })).optional(),
  recent_updates: z.array(z.object({
    id: z.string(),
    type: z.string(),
    description: z.string(),
    timestamp: z.string(),
    source: z.string().optional(),
  })).optional(),
  sync_queue: z.array(z.string()).optional(),
});

export const systemMetadataSchema = z.object({
  version: z.string(),
  created_at: z.string(),
  last_updated: z.string(),
  is_complete: z.boolean(),
  completeness_score: z.number().optional(),
  data_sources: z.array(z.string()).optional(),
  verification_status: z.enum(["unverified", "partial", "verified"]).optional(),
  ai_generated_fields: z.array(z.string()).optional(),
  manual_overrides: z.array(z.string()).optional(),
});

export const careerDigitalTwinFullSchema = z.object({
  id: z.string().optional(),
  identity: identitySchema.optional(),
  career_goals: careerGoalsSchema.optional(),
  skills: skillsSchema.optional(),
  experience: experienceSchema.optional(),
  projects: projectsSchema.optional(),
  education: educationSchema.optional(),
  certifications: certificationsSchema.optional(),
  performance_metrics: performanceMetricsSchema.optional(),
  behavioral_signals: behavioralSignalsSchema.optional(),
  learning_activity: learningActivitySchema.optional(),
  work_patterns: workPatternsSchema.optional(),
  cultural_fit: culturalFitSchema.optional(),
  preferences: preferencesSchema.optional(),
  llm_embeddings: llmEmbeddingsSchema.optional(),
  real_time_data: realTimeDataSchema.optional(),
  system_metadata: systemMetadataSchema.optional(),
});

export type CareerDigitalTwinFull = z.infer<typeof careerDigitalTwinFullSchema>;
export type Identity = z.infer<typeof identitySchema>;
export type CareerGoals = z.infer<typeof careerGoalsSchema>;
export type Skills = z.infer<typeof skillsSchema>;
export type Experience = z.infer<typeof experienceSchema>;
export type Projects = z.infer<typeof projectsSchema>;
export type Education = z.infer<typeof educationSchema>;
export type Certifications = z.infer<typeof certificationsSchema>;
export type PerformanceMetrics = z.infer<typeof performanceMetricsSchema>;
export type BehavioralSignals = z.infer<typeof behavioralSignalsSchema>;
export type LearningActivity = z.infer<typeof learningActivitySchema>;
export type WorkPatterns = z.infer<typeof workPatternsSchema>;
export type CulturalFit = z.infer<typeof culturalFitSchema>;
export type Preferences = z.infer<typeof preferencesSchema>;
export type LLMEmbeddings = z.infer<typeof llmEmbeddingsSchema>;
export type RealTimeData = z.infer<typeof realTimeDataSchema>;
export type SystemMetadata = z.infer<typeof systemMetadataSchema>;
export type IntegrationStatus = z.infer<typeof integrationStatusSchema>;

export function createMockDigitalTwin(userId: string): CareerDigitalTwinFull {
  return {
    id: userId,
    identity: {
      full_name: "Ahmed Hassan",
      nationality: "Egyptian",
      location: "Cairo, Egypt",
      preferred_countries: ["UAE", "Saudi Arabia", "Qatar"],
      languages: [
        { language: "Arabic", proficiency: "native" },
        { language: "English", proficiency: "fluent" },
      ],
      contact: {
        email: "ahmed.hassan@example.com",
        linkedin: "https://linkedin.com/in/ahmedhassan",
        github: "https://github.com/ahmedhassan",
      },
      professional_headline: "Senior MEP BIM Engineer",
      bio: "Experienced BIM engineer specializing in MEP coordination for large-scale commercial projects.",
    },
    career_goals: {
      short_term: ["Lead BIM Coordinator role", "Revit certification"],
      long_term: ["BIM Director", "Start consulting firm"],
      target_roles: ["BIM Manager", "MEP Lead", "Digital Construction Lead"],
      target_industries: ["Commercial Real Estate", "Healthcare", "Data Centers"],
      salary_expectation: { min: 80000, max: 120000, currency: "USD" },
      work_mode_preference: "hybrid",
      relocation_willingness: true,
    },
    skills: {
      technical_skills: [
        { name: "Revit", category: "BIM", proficiency_level: 9, years_of_experience: 7, verified: true },
        { name: "AutoCAD", category: "CAD", proficiency_level: 8, years_of_experience: 10, verified: true },
        { name: "Navisworks", category: "BIM", proficiency_level: 7, years_of_experience: 5, verified: false },
        { name: "Dynamo", category: "Automation", proficiency_level: 6, years_of_experience: 3, verified: false },
      ],
      soft_skills: [
        { name: "Team Leadership", proficiency_level: 8 },
        { name: "Project Management", proficiency_level: 7 },
        { name: "Communication", proficiency_level: 8 },
      ],
      tools: [
        { name: "BIM 360", proficiency_level: 8 },
        { name: "Bluebeam", proficiency_level: 7 },
      ],
      skill_gaps: ["Python Scripting", "Machine Learning for BIM"],
      recommended_skills: ["Digital Twin Technologies", "Cloud Computing"],
    },
    experience: {
      work_history: [
        {
          id: "exp1",
          company: "Hassan Engineering Consultants",
          title: "Senior BIM Engineer",
          location: "Cairo, Egypt",
          start_date: "2020-01",
          is_current: true,
          description: "Leading MEP coordination for major commercial projects",
          achievements: [
            "Reduced clash detection time by 40%",
            "Implemented automated QA workflows",
          ],
          skills_used: ["Revit", "Navisworks", "BIM 360"],
        },
        {
          id: "exp2",
          company: "Al Habtoor Group",
          title: "BIM Coordinator",
          location: "Dubai, UAE",
          start_date: "2017-06",
          end_date: "2019-12",
          description: "Coordinated MEP systems for high-rise developments",
          achievements: [
            "Managed BIM for $200M mixed-use development",
            "Trained team of 5 junior BIM technicians",
          ],
          skills_used: ["Revit", "AutoCAD", "Navisworks"],
        },
      ],
      total_years: 8,
      industries: ["Commercial Real Estate", "Hospitality", "Healthcare"],
      roles_held: ["BIM Technician", "BIM Coordinator", "Senior BIM Engineer"],
      career_progression: "steady_growth",
    },
    projects: {
      items: [
        {
          id: "proj1",
          name: "Cairo Business Park",
          description: "500,000 sqft commercial complex",
          role: "Lead BIM Coordinator",
          status: "completed",
          technologies: ["Revit", "Navisworks", "BIM 360"],
          team_size: 12,
          outcomes: ["Zero clash at handover", "15% time savings"],
        },
        {
          id: "proj2",
          name: "Riyadh Metro Station",
          description: "Underground transit hub with retail",
          role: "MEP BIM Lead",
          status: "in_progress",
          technologies: ["Revit", "Dynamo", "Power BI"],
          team_size: 8,
        },
      ],
      total_count: 15,
      featured: ["proj1", "proj2"],
    },
    education: {
      items: [
        {
          id: "edu1",
          institution: "Cairo University",
          degree: "Bachelor of Science",
          field_of_study: "Mechanical Engineering",
          end_date: "2015",
          verified: true,
        },
      ],
      highest_degree: "Bachelor of Science",
    },
    certifications: {
      items: [
        {
          id: "cert1",
          name: "Autodesk Certified Professional: Revit for MEP",
          issuer: "Autodesk",
          issue_date: "2022-03",
          expiry_date: "2025-03",
          verified: true,
        },
        {
          id: "cert2",
          name: "BIM Level 2 Certificate",
          issuer: "BRE Academy",
          issue_date: "2021-06",
          verified: true,
        },
      ],
      total_count: 5,
    },
    performance_metrics: {
      readiness_score: 87,
      profile_completeness: 92,
      skill_verification_rate: 65,
      assessment_scores: {
        technical: 88,
        behavioral: 82,
        cultural_fit: 90,
      },
      engagement_score: 75,
      project_completion_rate: 95,
      learning_velocity: 8,
    },
    behavioral_signals: {
      communication_style: "collaborative",
      work_style: "detail-oriented",
      leadership_style: "servant-leader",
      collaboration_preference: "team-based",
      decision_making_style: "analytical",
      personality_type: "INTJ",
      big_five: {
        openness: 75,
        conscientiousness: 85,
        extraversion: 55,
        agreeableness: 70,
        neuroticism: 30,
      },
    },
    learning_activity: {
      courses_completed: [
        {
          id: "course1",
          name: "Advanced Dynamo for BIM Automation",
          provider: "LinkedIn Learning",
          completion_date: "2024-01",
          skills_gained: ["Dynamo", "Python", "Automation"],
        },
      ],
      courses_in_progress: [
        {
          id: "course2",
          name: "Machine Learning for AEC",
          provider: "Coursera",
          progress: 45,
        },
      ],
      learning_hours_monthly: 12,
      preferred_learning_style: "video",
      learning_streak: 15,
      topics_of_interest: ["AI in Construction", "Digital Twins", "Sustainability"],
    },
    work_patterns: {
      average_hours_weekly: 45,
      peak_productivity_hours: ["09:00", "10:00", "14:00", "15:00"],
      meeting_frequency: "moderate",
      focus_time_preference: "morning",
      collaboration_hours: 15,
      deep_work_blocks: 4,
      tools_usage: {
        revit: 60,
        navisworks: 20,
        bim360: 15,
        other: 5,
      },
    },
    cultural_fit: {
      archetype: "innovator",
      values: ["Excellence", "Innovation", "Collaboration", "Integrity"],
      work_environment_preference: "flexible",
      team_size_preference: "medium",
      management_style_preference: "autonomous",
      diversity_appreciation: 85,
      change_adaptability: 80,
      conflict_resolution_style: "collaborative",
    },
    preferences: {
      job_alerts: true,
      visibility: "employers_only",
      notification_preferences: {
        email: true,
        push: true,
        sms: false,
      },
      data_sharing: {
        linkedin: true,
        github: true,
        calendar: false,
        learning_platforms: true,
      },
    },
    real_time_data: {
      integrations: {
        linkedin: { connected: true, last_sync: new Date().toISOString(), status: "active", data_count: 156 },
        github: { connected: true, last_sync: new Date().toISOString(), status: "active", data_count: 42 },
        autodesk: { connected: true, last_sync: new Date().toISOString(), status: "active", data_count: 89 },
        google_calendar: { connected: false, status: "disconnected" },
        coursera: { connected: true, status: "pending", last_sync: new Date(Date.now() - 86400000).toISOString() },
      },
      last_activity: new Date().toISOString(),
      pending_tasks: [
        { id: "task1", type: "certification", title: "Complete Revit Assessment", priority: "high", status: "pending" },
        { id: "task2", type: "profile", title: "Add recent project", priority: "medium", status: "in_progress" },
        { id: "task3", type: "learning", title: "Finish ML course module", priority: "low", status: "pending" },
      ],
      recent_updates: [
        { id: "upd1", type: "github", description: "Pushed 3 commits to revit-automation repo", timestamp: new Date().toISOString(), source: "github" },
        { id: "upd2", type: "linkedin", description: "Profile viewed by 5 employers", timestamp: new Date(Date.now() - 3600000).toISOString(), source: "linkedin" },
        { id: "upd3", type: "learning", description: "Completed Dynamo scripting module", timestamp: new Date(Date.now() - 86400000).toISOString(), source: "coursera" },
      ],
    },
    system_metadata: {
      version: "2.0",
      created_at: "2024-01-15T00:00:00Z",
      last_updated: new Date().toISOString(),
      is_complete: true,
      completeness_score: 92,
      data_sources: ["manual", "linkedin", "github", "autodesk", "coursera"],
      verification_status: "partial",
    },
  };
}
