# Daleel.ai - Verified Talent Justification Engine

## Overview

Daleel.ai is a B2B SaaS platform for screening and assessing talent with AI-powered justification of candidate potential. The system uses multi-layered evaluation (CV parsing, skill scoring, experience analysis, behavioral and cognitive profiling) to provide employers with evidence-based hiring recommendations.

Core flow: Employer registers → adds candidates (with CV upload) → system parses CV and extracts profile → scoring engine evaluates 4 dimensions (technical, cognitive, behavioral, experience) → generates justification report with recommendation, confidence level, risk factors, and growth indicators.

## System Architecture

### Dual-Server Architecture
- **Frontend**: React + Vite served via Express on port 5000
- **Backend**: Python FastAPI on internal port 8000
- **Proxy**: Express proxies `/api/*` requests to FastAPI (path preserved)
- **Database**: Supabase PostgreSQL with pgvector extension (384-dim embeddings)
- **Auth**: JWT tokens (python-jose + bcrypt), stored in localStorage

### Key Technical Details
- Express spawns FastAPI as child process on startup
- `express.json()` is NOT used (would consume body before proxy)
- Supabase connection uses pooler URL with URL-encoded password
- Frontend uses `@tanstack/react-query` with JWT auth headers

## Recent Changes (February 2026)

### Complete Rebuild as Talent Justification Engine
- Replaced AEC intake/screening with general-purpose talent justification engine
- Python/FastAPI backend replacing Express API routes
- Supabase PostgreSQL database (11 tables) replacing Drizzle/Neon
- JWT-based auth replacing session-based auth
- New scoring engine with 4-dimension evaluation + justification reports
- New frontend: landing page, auth, employer dashboard, candidate detail, public apply

## Frontend Routes
- `/` - Landing page (public)
- `/login` - Login page
- `/register` - Register page
- `/apply` - Public candidate application (no auth)
- `/employer/dashboard` - Employer dashboard with candidate table (protected)
- `/employer/candidates/:id` - Candidate detail with profile/scores/justification (protected)

## API Routes (FastAPI, proxied through Express)
- `POST /api/auth/register` - Register user with organization
- `POST /api/auth/login` - Login, returns JWT
- `GET /api/candidates` - List employer's candidates
- `POST /api/candidates` - Add candidate with CV (FormData)
- `GET /api/candidates/:id` - Get candidate details
- `GET /api/candidates/:id/profile` - Get parsed CV profile
- `POST /api/candidates/:id/score` - Run scoring engine
- `GET /api/candidates/:id/justification` - Get justification report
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
- `backend/services/scoring_engine.py` - 4-dimension scoring + justification generation
- `backend/routes/auth_routes.py` - Auth endpoints
- `backend/routes/candidate_routes.py` - Candidate CRUD + scoring (protected)
- `backend/routes/public_routes.py` - Public application endpoint

### Frontend (React + Vite)
- `client/src/App.tsx` - Main app with JWT-based routing
- `client/src/lib/queryClient.ts` - React Query client with JWT auth headers
- `client/src/pages/auth.tsx` - Login/Register with tabs
- `client/src/pages/landing.tsx` - Public landing page
- `client/src/pages/employer-dashboard-new.tsx` - Dashboard with candidate table
- `client/src/pages/candidate-detail.tsx` - Candidate detail with radar chart
- `client/src/pages/public-apply.tsx` - Public candidate application

### Server (Express proxy)
- `server/index.ts` - Express server + FastAPI child process spawn
- `server/routes.ts` - HTTP proxy middleware to FastAPI
- `server/vite.ts` - Vite dev server setup (DO NOT MODIFY)

## Database Schema (Supabase)
11 tables with pgvector extension:
- `organizations` - Employer organizations
- `users` - Users with roles (admin, hiring_manager, recruiter, candidate)
- `candidates` - Candidate records with parsed status
- `candidate_profiles` - Parsed CV data (education, experience, skills, tools)
- `skills_master` - Skills catalog with embeddings
- `questions` - Assessment questions (for future Layer 3)
- `assessment_sessions` - Assessment session tracking
- `responses` - Assessment responses
- `behavior_scores` - Big Five personality scores
- `cognitive_scores` - Cognitive ability scores
- `potential_scores` - Final scores with justification reports

## Scoring Dimensions
1. **Technical Score** (30% weight) - Skills, tools, experience count
2. **Cognitive Score** (20% weight) - Logical + reasoning scores
3. **Behavioral Alignment** (20% weight) - Big Five personality fit
4. **Experience Depth** (30% weight) - Years, leadership, education level

## External Dependencies
- **Supabase**: PostgreSQL database with pgvector
- **psycopg2**: Python PostgreSQL driver
- **FastAPI + Uvicorn**: Python web framework
- **pdfplumber**: PDF text extraction
- **python-jose + bcrypt**: JWT auth
- **React Query**: Frontend server state
- **Shadcn/ui + Tailwind**: UI components
- **http-proxy-middleware**: Express → FastAPI proxy

## User Preferences
Preferred communication style: Simple, everyday language.

## Forbidden Changes
- NEVER modify `vite.config.ts` or `server/vite.ts`
- NEVER edit `package.json` directly
- NEVER edit `drizzle.config.ts`
