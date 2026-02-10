# Daleel.ai - AEC Candidate Intake & Screening Engine

## Overview

Daleel.ai is a focused AEC (Architecture, Engineering, Construction) candidate intake and screening platform. Employers create hiring campaigns with public intake links, screen high-volume candidates through AI-powered Layer 1 skill confidence scoring (CV consistency, role relevance, experience alignment), and conduct deeper Layer 2 technical evaluations for shortlisted candidates only.

Core flow: Employer creates campaign → shares public link → candidates complete <10 min intake (CV upload → confirm → 5 questions → submit) → employer reviews candidates in table view with filtering/sorting → shortlists → triggers Layer 2 scenarios → makes hiring decisions.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (February 2026)

### AEC Intake & Screening Rebuild
- Pivoted from v2 multi-industry CDT/EDT to focused AEC intake/screening use case
- New `campaigns` and `candidates` database tables with proper enums
- Public intake flow at `/apply/:slug` (no auth required)
- Layer 1 deterministic scoring: CV consistency, role relevance, experience alignment, skill confidence
- Layer 2 AI-powered technical scenario evaluation for shortlisted candidates
- Employer campaign management with candidate table, filtering, sorting, status management
- Updated navigation: Campaigns as primary employer feature

### Key Routes
- `/apply/:slug` - Public candidate intake (no auth, no header)
- `/employer/campaigns` - Campaign list with create dialog
- `/employer/campaigns/:id` - Campaign detail with candidate table

### API Routes
- `POST /api/campaigns` - Create campaign
- `GET /api/campaigns` - List employer campaigns
- `GET /api/campaigns/:id` - Get campaign details
- `GET /api/campaigns/:id/candidates` - List campaign candidates
- `GET /api/campaigns/public/:slug` - Public campaign info for intake
- `POST /api/campaigns/:slug/apply` - Submit candidate application (multipart with CV)
- `POST /api/candidates/:id/shortlist` - Shortlist candidate
- `POST /api/candidates/:id/reject` - Reject candidate
- `PATCH /api/candidates/:id` - Update candidate (notes)
- `POST /api/candidates/:id/generate-layer2` - Generate Layer 2 scenarios
- `POST /api/candidates/:id/submit-layer2` - Submit and evaluate Layer 2 responses

## System Architecture

### UI/UX Decisions
Modern teal-white theme with Shadcn/ui components, Tailwind CSS styling. Key UI elements:
- Public intake: clean 4-step wizard (CV upload → confirm data → quick questions → review & submit)
- Employer campaigns: sortable/filterable candidate table, status counts, candidate detail drawer
- Layer 1 scores displayed as percentages with confidence badges (High/Medium/Low)
- Layer 2 evaluation reports with strengths, weaknesses, interview focus areas

### Technical Stack
- **Frontend**: React + TypeScript, Vite, Wouter routing, React Query
- **Backend**: Express.js with TypeScript, RESTful APIs
- **AI Integration**: Replit AI Integrations (OpenAI-compatible) for Layer 2 evaluation
- **Authentication**: Custom bcrypt + PostgreSQL session storage (intake routes are public)
- **File uploads**: Multer for CV files (stored in `/uploads/intake-cvs/`)
- **Database**: PostgreSQL with Drizzle ORM

### AEC Domain
- 12 disciplines: MEP, BIM, Civil, Architectural, Structural, Electrical, Mechanical, Plumbing, Fire Protection, Sustainability, Project Management, Other
- 24 common AEC tools (Revit, AutoCAD, Navisworks, etc.)
- 14 project types (Commercial, Residential, Healthcare, etc.)

### Candidate Status Flow
`applied` → `screened` (after Layer 1) → `shortlisted` (employer action) → `advanced` (after Layer 2) → `rejected` (employer action at any stage)

### Key Files
- `shared/schema.ts` - Database schema with campaigns and candidates tables
- `server/storage.ts` - Storage interface and CRUD operations
- `server/campaignRoutes.ts` - All campaign and candidate API routes
- `server/intakeCvParser.ts` - CV text extraction (PDF support)
- `server/layer1Scoring.ts` - Deterministic Layer 1 skill confidence scoring
- `server/layer2Evaluation.ts` - AI-powered Layer 2 scenario generation and evaluation
- `client/src/pages/intake.tsx` - Public candidate intake 4-step flow
- `client/src/pages/employer/campaigns.tsx` - Campaign list and create dialog
- `client/src/pages/employer/campaign-detail.tsx` - Campaign detail with candidate table and drawer
- `client/src/components/employer/EmployerLayout.tsx` - Employer sidebar navigation

### Database Schema
- PostgreSQL with Drizzle ORM
- UUID primary keys for campaigns and candidates
- JSONB fields for parsedCv, confirmedData, intakeResponses, layer1Scores, layer2Assessment
- Enum types for AEC disciplines and candidate statuses
- Legacy tables (users, profiles, talentData, employerData) still exist

## External Dependencies

- **Replit AI Integrations**: OpenAI-compatible LLM access for Layer 2 evaluation
- **PostgreSQL**: Primary database
- **Multer**: File upload middleware for CVs
- **pdf-parse**: PDF text extraction
- **Shadcn/ui + Radix UI**: Component library
- **React Query**: Server state management
- **Drizzle ORM**: Database ORM
- **Tailwind CSS**: Styling framework
