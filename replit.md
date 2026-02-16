# Daleel.ai - Verified Talent Justification Engine

## Overview

Daleel.ai is a B2B SaaS platform for screening and assessing talent with AI-powered justification of candidate potential. The system uses multi-layered evaluation (AI CV parsing, IRT-based adaptive assessments, 4-dimension scoring, and GPT-powered justification reports) to provide employers with evidence-based hiring recommendations.

Core flow: Employer registers → creates job posting → generates referral link → shares with candidates → candidate clicks link, uploads CV (AI-parsed), takes adaptive IRT assessment → scoring engine evaluates 4 dimensions (technical, cognitive, behavioral, experience) → AI generates justification report with recommendation, confidence level, risk factors, and growth indicators.

## System Architecture

### Dual-Server Architecture
- **Frontend**: React + Vite served via Express on port 5000
- **Backend**: Python FastAPI on internal port 8000
- **Proxy**: Express proxies `/api/*` requests to FastAPI (path preserved)
- **Database**: Supabase PostgreSQL with pgvector extension (384-dim embeddings)
- **Auth**: JWT tokens (python-jose + bcrypt), stored in localStorage as "daleel_token"
- **AI**: OpenAI GPT (via Replit AI Integrations) for CV parsing, question generation, and justification reports

### Key Technical Details
- Express spawns FastAPI as child process on startup
- Express handles `/api/email/*` routes directly (before proxy) for Resend email integration
- `express.json()` is NOT used globally (would consume body before proxy), only on specific Express routes
- Supabase connection uses pooler URL with URL-encoded password
- Frontend uses `@tanstack/react-query` with JWT auth headers
- IRT engine uses 2PL model with MLE ability estimation
- AI service uses OpenAI Python SDK with Replit AI Integrations env vars

## Recent Changes (February 2026)

### V2 Complete Rebuild
- Job postings and referral link system for candidate sourcing
- IRT-based adaptive assessment engine (2PL model)
- AI-powered CV parsing, question generation, and justification reports via OpenAI
- Modern frontend with framer-motion animations and gradients
- Referral flow: share link → candidate applies → takes assessment → employer reviews results
- Assessment results with theta/SE tracking and cognitive score integration
- 6 new database tables: job_postings, referral_links, assessment_questions, assessment_sessions, assessment_responses, ai_reports
- Semantic skill matching via OpenAI embeddings (text-embedding-3-small, 384-dim) with pgvector cosine similarity
- Behavioral assessment (Big Five personality inventory) with 20 Likert-scale questions
- 3 new tables: candidate_skill_embeddings, job_skill_embeddings, behavioral_questions
- Skill gap analysis showing matched/missing skills and match percentage on candidate detail

### Assessment Enhancement (Feb 16, 2026)
- Assessment intro → guidelines flow: candidates see IRT philosophy, adaptive testing explanation, and quick tips before starting
- Side panel "Learning Insights" shows explanation history for each answered question during assessment
- Questions are now scenario-based (2-4 sentences) with substantive answer options and thorough explanations (3-5 sentences)
- AI question generation now deeply specializes by talent discipline (mechanical, electrical, structural, GIS, etc.) based on job posting
- Job context (title, skills) shown throughout the assessment experience
- Manual "Next Question" button after answering so candidates can read explanations fully
- IRT Done phase shows performance summary with correct/incorrect counts and question review
- New endpoint: GET /api/assessment/job-info/:jobId for pre-loading job context

### Latest Features (Feb 15-16, 2026)
- AI-assisted job post creation: describe needs in freeform prompt → AI generates title, description, skills, experience requirements
- Personalized career development report for candidates with AI-generated career paths, learning roadmap, goals, and personality insights
- Team access management: admins invite section heads by email with role-based job access
- Team invitation flow: invite → join via link with password creation → auto-assigned to organization and jobs
- Built-in SMTP email sender for invitations (Gmail/any SMTP, no third-party service needed)
- Share invitation links via WhatsApp, Gmail, Outlook, default email app, or copy link
- 2 new tables: team_invitations, user_job_access
- Auth page updated with logo image and tagline
- OAuth uses HMAC-signed state tokens (stateless, works across autoscale)
- `/api/auth/me` endpoint for current user info

## Frontend Routes
- `/` - Landing page (public, framer-motion animations)
- `/login` - Login page (auth tabs)
- `/register` - Register page (auth tabs)
- `/apply` - Public candidate application (no auth)
- `/refer/:token` - Referral-based application (validates link, shows job info)
- `/profile-review/:candidateId` - Profile review with editable parsed CV data (public, candidate flow)
- `/assessment/:candidateId` - Adaptive IRT assessment with time estimate (with ?job= query param)
- `/results/:candidateId` - Candidate results page with radar chart, strengths, areas for growth
- `/join/:token` - Team invitation acceptance page (public, creates account + joins org)
- `/employer/dashboard` - Employer dashboard with sortable candidate table + job postings + team management tabs (protected)
- `/employer/candidates/:id` - Candidate detail with Profile/Skill Map/Scores/Assessment/AI Report tabs + Export PDF (protected)

## API Routes (FastAPI, proxied through Express)
### Auth
- `POST /api/auth/register` - Register user with organization
- `POST /api/auth/login` - Login, returns JWT
- `GET /api/auth/google` - Google OAuth redirect
- `GET /api/auth/google/callback` - Google OAuth callback
- `GET /api/auth/linkedin` - LinkedIn OAuth redirect
- `GET /api/auth/linkedin/callback` - LinkedIn OAuth callback

### Candidates
- `GET /api/candidates` - List employer's candidates (protected)
- `POST /api/candidates` - Add candidate with CV (FormData, protected)
- `GET /api/candidates/:id` - Get candidate details (protected)
- `GET /api/candidates/:id/profile` - Get parsed CV profile (protected)
- `GET /api/candidates/:id/skill-match` - Get semantic skill-job match analysis (protected)
- `POST /api/candidates/:id/score` - Run AI scoring engine (protected)
- `GET /api/candidates/:id/justification` - Get justification report (protected)

### Jobs
- `GET /api/jobs` - List job postings (protected)
- `POST /api/jobs` - Create job posting (protected)
- `GET /api/jobs/:id` - Get job details (protected)
- `POST /api/jobs/:id/referral-link` - Generate referral link (protected)
- `GET /api/jobs/:id/referral-links` - List referral links (protected)
- `POST /api/jobs/:id/generate-questions` - AI-generate assessment questions (protected)
- `POST /api/jobs/ai-recommend` - AI-generate job posting from freeform prompt (protected)
- `GET /api/jobs/referral/validate/:token` - Validate referral link (public)

### Team
- `POST /api/team/invite` - Invite team member by email (protected, admin/hiring_manager)
- `GET /api/team/members` - List team members (protected)
- `GET /api/team/invitations` - List invitations (protected)
- `DELETE /api/team/invitations/:id` - Revoke invitation (protected)
- `PUT /api/team/members/:id/access` - Update member role and job access (protected)
- `DELETE /api/team/members/:id` - Remove team member (protected)
- `GET /api/team/join/:token` - Validate invitation link (public)
- `POST /api/team/join/:token` - Accept invitation and create/update account (public)

### Assessment
- `POST /api/assessment/start` - Start assessment session (public)
- `POST /api/assessment/:sessionId/answer` - Submit answer (public)
- `GET /api/assessment/:sessionId` - Get session details
- `GET /api/assessment/candidate/:id/results` - Get candidate assessment results
- `GET /api/assessment/behavioral/questions` - Get behavioral assessment questions (public)
- `POST /api/assessment/behavioral/submit/:candidateId` - Submit behavioral answers (public)

### Email (Express-handled, not proxied)
- `POST /api/email/send-invite` - Send team invitation email via Resend

### Public
- `POST /api/public/apply` - Public candidate application (FormData)
- `GET /api/health` - Health check

## Key Files

### Backend (Python/FastAPI)
- `backend/app.py` - FastAPI application with CORS, routers
- `backend/config.py` - Environment config (Supabase, JWT, uploads)
- `backend/database.py` - PostgreSQL connection via psycopg2 (Supabase pooler)
- `backend/models.py` - Pydantic request/response models
- `backend/deps.py` - FastAPI dependencies (auth guard)
- `backend/services/auth_service.py` - JWT auth, password hashing
- `backend/services/cv_parser.py` - PDF text extraction + section parsing
- `backend/services/ai_service.py` - OpenAI integration (CV parsing, question generation, justification)
- `backend/services/irt_engine.py` - IRT 2PL model (adaptive item selection, MLE estimation, stopping criteria)
- `backend/services/scoring_engine.py` - 4-dimension scoring + AI justification generation
- `backend/services/skill_matching.py` - OpenAI embeddings + pgvector cosine similarity for skill-job matching
- `backend/routes/auth_routes.py` - Auth endpoints
- `backend/routes/candidate_routes.py` - Candidate CRUD + scoring (protected)
- `backend/routes/public_routes.py` - Public application endpoint
- `backend/routes/job_routes.py` - Job posting CRUD + referral links + question generation
- `backend/routes/assessment_routes.py` - Assessment session management + IRT integration
- `backend/migrate_v2.py` - Database migration script for V2 tables

### Frontend (React + Vite)
- `client/src/App.tsx` - Main app with JWT-based routing (wouter)
- `client/src/lib/queryClient.ts` - React Query client with JWT auth headers
- `client/src/pages/auth.tsx` - Login/Register with tabs and form validation
- `client/src/pages/landing.tsx` - Public landing page with framer-motion animations
- `client/src/pages/employer-dashboard-new.tsx` - Dashboard with sortable candidates table + job postings tabs
- `client/src/pages/candidate-detail.tsx` - Candidate detail with radar chart + 5 tabs (profile/skill map/scores/assessment/AI report) + Export PDF
- `client/src/pages/public-apply.tsx` - Public candidate application with CV upload
- `client/src/pages/referral-apply.tsx` - Referral-based application (validates link, shows job info, multi-step flow)
- `client/src/pages/profile-review.tsx` - Profile review with editable skills/tools after CV parsing
- `client/src/pages/assessment.tsx` - Adaptive IRT assessment UI with time estimate and answer feedback
- `client/src/pages/candidate-results.tsx` - Candidate results with radar chart, strengths, areas for growth

### Server (Express proxy + email)
- `server/index.ts` - Express server + FastAPI child process spawn
- `server/routes.ts` - HTTP proxy middleware to FastAPI + email API route
- `server/email.ts` - Resend email service (team invitation emails via Replit connector)
- `server/vite.ts` - Vite dev server setup (DO NOT MODIFY)

## Database Schema (Supabase)
17 tables with pgvector extension:
- `organizations` - Employer organizations
- `users` - Users with roles (admin, hiring_manager, recruiter, candidate)
- `candidates` - Candidate records with parsed status, job_posting_id, referral_link_id
- `candidate_profiles` - Parsed CV data (education, experience, skills, tools)
- `skills_master` - Skills catalog with embeddings
- `questions` - Legacy assessment questions
- `behavior_scores` - Big Five personality scores
- `cognitive_scores` - Cognitive ability scores
- `potential_scores` - Final scores with justification reports (unique per candidate)
- `job_postings` - Job postings with title, description, skills_required
- `referral_links` - Referral links with token, uses_count, max_uses, expiry
- `assessment_questions` - IRT assessment questions with difficulty, discrimination, guessing params
- `assessment_sessions` - Assessment sessions with theta, SE, status tracking
- `assessment_responses` - Individual question responses with theta_after, se_after
- `ai_reports` - AI-generated reports (cv_analysis, justification, full_report)
- `candidate_skill_embeddings` - Candidate skill vectors (384-dim) for semantic matching
- `job_skill_embeddings` - Job required skill vectors for semantic matching
- `behavioral_questions` - Big Five personality assessment questions (20 Likert-scale)

## IRT Assessment Engine
- **Model**: 2-Parameter Logistic (2PL) with guessing parameter
- **Parameters**: difficulty (b), discrimination (a), guessing (c)
- **Estimation**: Maximum Likelihood Estimation (MLE) with 30 iterations
- **Item Selection**: Maximum information at current theta
- **Stopping Criteria**: Max questions reached OR SE < 0.3
- **Score Conversion**: theta mapped to 0-100 scale via sigmoid

## Scoring Dimensions
1. **Technical Score** (30% weight) - Skills, tools, experience count
2. **Cognitive Score** (20% weight) - IRT assessment theta → score
3. **Behavioral Alignment** (20% weight) - Big Five personality fit
4. **Experience Depth** (30% weight) - Years, leadership, education level

## External Dependencies
- **Supabase**: PostgreSQL database with pgvector
- **psycopg2**: Python PostgreSQL driver
- **FastAPI + Uvicorn**: Python web framework
- **pdfplumber**: PDF text extraction
- **python-jose + bcrypt**: JWT auth
- **OpenAI Python SDK**: AI integration (via Replit AI Integrations)
- **React Query**: Frontend server state
- **Shadcn/ui + Tailwind**: UI components
- **framer-motion**: Frontend animations
- **http-proxy-middleware**: Express → FastAPI proxy

## User Preferences
Preferred communication style: Simple, everyday language.

## Forbidden Changes
- NEVER modify `vite.config.ts` or `server/vite.ts`
- NEVER edit `package.json` directly
- NEVER edit `drizzle.config.ts`
