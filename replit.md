# Daleel.ai - Verified Talent Justification Engine

## Overview
Daleel.ai is a B2B SaaS platform designed to revolutionize talent screening and assessment. It provides employers with evidence-based hiring recommendations through an AI-powered justification engine. The system integrates multi-layered evaluation, including AI CV parsing, IRT-based adaptive assessments, 4-dimension scoring, and GPT-powered justification reports. This comprehensive approach aims to give a holistic view of candidate potential, encompassing technical, cognitive, behavioral, and experience dimensions. The project's ambition is to streamline the hiring process, reduce bias, and improve the quality of hires for businesses.

## User Preferences
Preferred communication style: Simple, everyday language.

Forbidden Changes:
- NEVER modify `vite.config.ts` or `server/vite.ts`
- NEVER edit `package.json` directly
- NEVER edit `drizzle.config.ts`

## System Architecture

### Dual-Server Architecture
- **Frontend**: React + Vite, served by Express on port 5000.
- **Backend**: Python FastAPI, running on internal port 8000.
- **Proxy**: Express handles `/api/*` requests, forwarding them to FastAPI.
- **Database**: Supabase PostgreSQL, enhanced with the `pgvector` extension for 384-dimensional embeddings.
- **Authentication**: JWT tokens (python-jose + bcrypt) for secure user sessions.
- **AI Integration**: Utilizes OpenAI GPT models (via Replit AI Integrations) for advanced functionalities like CV parsing, question generation, and justification report creation.

### Technical Implementations and Features
- **IRT-based Adaptive Assessment Engine**: Employs a 2-Parameter Logistic (2PL) model for adaptive item selection, Maximum Likelihood Estimation (MLE) for ability estimation, and specific stopping criteria (max questions or SE < 0.3). Theta scores are mapped to a 0-100 scale.
- **4-Dimension Scoring**: Evaluates candidates across Technical (30%), Cognitive (20%), Behavioral Alignment (20%), and Experience Depth (30%) dimensions.
- **AI-powered CV Parsing & Skill Matching**: Extracts and analyzes CV data, and performs semantic skill matching using OpenAI embeddings and `pgvector` for cosine similarity.
- **Behavioral Assessment**: Incorporates a Big Five personality inventory with 20 Likert-scale questions.
- **Job Posting & Referral System**: Employers can create job postings, generate unique referral links for candidates, and manage the application flow.
- **AI-assisted Job Post Creation**: Allows AI to generate job titles, descriptions, skills, and requirements from freeform prompts.
- **Team Management & RBAC**: Centralized role-based access control (`backend/services/rbac.py`) with 4 roles: admin > hiring_manager > section_head > viewer. 13 permission categories control access to team management, campaigns, candidates, and data export. Job-level access filtering for restricted roles. Role escalation prevention. API endpoints: `/api/team/permissions` (user's permissions), `/api/team/roles` (assignable roles).
- **Campaign Workflow Platform**: An enterprise layer for orchestrating hiring campaigns, including configurable pipeline stages (sourced, screened, assessed, shortlisted, etc.), candidate import (CSV file upload + paste), rule-based and AI screening, bulk scoring, auto-shortlisting, approval governance with audit trails, CSV/JSON export, decision logging, and feedback loop with calibration tracking. Campaign roles have a `description` field with AI-assisted generation (`POST /api/campaigns/generate-role-description`) that tailors assessment questions to the specific role context.
- **DKT-aware Question Generation**: Assessment questions are generated with Deep Knowledge Tracing structure — questions form prerequisite skill chains at multiple difficulty tiers (Foundation→Application→Analysis→Expert) to trace exactly where candidate knowledge begins and ends. Questions reference real industry codes, standards, formulas, and tool-specific workflows. Both campaign-level (`ai_generate_questions`) and V4 role-level (`generate_role_questions`) generators use this approach.
- **Self-Directed Skill Verification (Workera-style)**: Candidates applying without referral links get a personalized skill verification assessment. AI generates questions based on CV-detected skills, providing per-skill proficiency benchmarking. The flow: public-apply → profile-review (with skill generation step) → assessment (skill verification mode) → results.
- **Career Development Report PDF**: Server-side PDF generation using fpdf2 with branded layout, multi-section report including scores, strengths, career paths, learning roadmap, and goals. Downloadable from the candidate results page.
- **V5 Capability Intelligence Engine**: Multi-layer skill intelligence with 4-state skill classification (Verified Skill, Verified Gap, Potential Skill, Potential Gap), Bayesian Knowledge Tracing (BKT) for mastery inference, domain proficiency aggregation (1-300 scale with Beginning/Developing/Accomplished bands), enhanced role fit modeling (fit_score, coverage, risk flags, narrative justification), and psychometric monitoring (difficulty drift, discrimination index, exposure rate, Cronbach's alpha reliability). Services: `skill_classifier.py`, `knowledge_tracing.py`, `domain_proficiency.py`, `role_fit_engine.py`, `psychometric_monitor.py`. API routes under `/api/v4/assessment/`.
- **Frontend UI/UX**: Modern professional design with Poppins (headings) + Montserrat (body) typography, teal/emerald brand palette, dark navy sidebar (#1a1f2e), borderless shadow cards, and polished animations via framer-motion. Built with Shadcn/ui + Tailwind CSS.
- **Email Services**: Express handles `/api/email/*` routes directly for Resend email integration (for invitations).
- **PDF Unicode Safety**: `CareerReportPDF` class in `pdf_service.py` uses `_safe_text()` to normalize unicode characters to latin-1 safe equivalents, preventing fpdf2 crashes on non-ASCII text.
- **Candidate Badge/Verification**: `GET /api/candidates/{id}/badge` returns badge_level (Advanced Validation/Applied Competency/Verified Exposure), overall_score, confidence_band, validated skills, and verification URL. Displayed on candidate-results.tsx.
- **CSV Import**: Supports multiple delimiters (comma, tab, semicolon), auto-detects headers, handles quoted fields. Both file upload and text-paste parsing.
- **Team Data Isolation**: `original_organization_id` column on users tracks pre-team org. RBAC `require_permission` enforced on all write endpoints.
- **Candidate Deletion**: Transactional cascade delete across all related tables (campaign_candidates, assessment_sessions, responses, scores, profiles, embeddings, skill data).
- **Auto-link Campaign Candidates**: When candidates apply via assessment/referral links, they are automatically inserted into `campaign_candidates` for the matching campaign role. A "Sync" button (`POST /api/campaigns/{id}/roles/{role_id}/sync-candidates`) retroactively links existing candidates to the pipeline. Candidate detail dialog shows profile, skills, 4-dimension AI scores, justification report with strengths/gaps/recommendation. Per-candidate "AI Score & Analyze" action triggers `POST /api/candidates/{id}/score`.

### Database Schema Highlights
- Core tables for `organizations` (with `plan_type`), `users`, `candidates`, `job_postings`, and `referral_links`.
- Specialized tables for `assessment_questions`, `assessment_sessions`, `assessment_responses` for the IRT engine.
- Embedding storage in `candidate_skill_embeddings` and `job_skill_embeddings`.
- Tables for `ai_reports`, `behavior_scores`, `cognitive_scores`, and `potential_scores` for comprehensive candidate evaluation.
- Campaign-specific tables: `campaigns`, `campaign_roles`, `workflow_configs`, `campaign_candidates` (with `intake_token`), `screening_results`, `approval_decisions`, `audit_log`.
- **Skill Graph tables** (V3): `skills` (name, category), `role_skills` (role_id, skill_id, weight 1-5), `candidate_skill_signals` (source: cv/scenario/assessment, strength 0-1), `candidate_skill_profiles` (aggregated final_score).
- **Decision tracking**: `decision_log` (campaign_candidate_id, action, user_id, comment, metadata).
- **Self-Assessment**: `self_assessments` (role_template, skills_assessed, skill_scores, overall_score, confidence_band, badge_level, is_public, public_token).
- **Feedback Loop**: `candidate_outcomes` (interviewed, hired, performance_band), `calibration_log` (predicted_decision, final_decision, mismatch_flag, model_version).
- **V4 Assessment Engine tables**: `roles` (name, version, experience_level), `role_questions` (role_id, skill_id, type [mcq/numerical/scenario/decision], initial_difficulty 1-5, expected_answer, solution_logic, scoring_rubric, cognitive_level, discrimination_estimate, calibration_status, times_served, times_correct, avg_response_time_ms), `assessment_attempts` (candidate_id, role_id, total_score, theta, se, response_time), `attempt_responses` (attempt_id, question_id, answer, score, is_correct, response_time_ms, theta_after, se_after), `candidate_skill_scores` (candidate_id, skill_id, ability, confidence, attempts_count).
- **V5 Capability Intelligence tables**: `skill_dependencies` (skill_id, prerequisite_skill_id, relationship_strength, relationship_type), `domain_proficiency` (candidate_id, domain_name, raw_score 1-300, proficiency_band, confidence_lower, confidence_upper, skill_count, assessed_skill_count), `psychometric_monitoring` (question_id, difficulty_drift, discrimination_index, exposure_rate, bias_flags JSONB, reliability_coefficient, sample_size). Extended `candidate_skill_scores` with: direct_score, inferred_score, mastery_probability, classification (4 states), confidence_band, evidence_sources JSONB, mastery_history JSONB.
- Migration scripts: `backend/migrate_v2.py`, `backend/migrate_campaigns.py`, `backend/migrate_v3.py`, `backend/migrate_v4.py`, `backend/migrate_v5.py`.

## External Dependencies
- **Supabase**: Primary database (PostgreSQL with `pgvector` extension).
- **psycopg2**: Python adapter for PostgreSQL.
- **FastAPI + Uvicorn**: Python web framework for the backend.
- **pdfplumber**: Used for PDF text extraction in CV parsing.
- **python-jose + bcrypt**: For JWT authentication and password hashing.
- **OpenAI Python SDK**: Integrated for various AI functionalities via Replit AI Integrations.
- **React Query**: Manages server state in the frontend.
- **Shadcn/ui + Tailwind CSS**: Frontend UI component library and styling framework.
- **framer-motion**: For animations in the frontend.
- **fpdf2**: Server-side PDF generation for career development reports.
- **http-proxy-middleware**: Used in Express for proxying requests to FastAPI.