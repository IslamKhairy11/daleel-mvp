# Daleel.ai - AEC Talent Matching Platform

## Overview

Daleel.ai is a specialized talent matching platform for the Architecture, Engineering, and Construction (AEC) industry in the MENA region. The platform creates "career digital twins" for talent by verifying skills through practical assessments and matching them with employers based on both technical skills and cultural fit.

The application enables:
- **Talent** to create verified profiles with skill assessments (particularly Revit L1 practical modeling)
- **Employers** to post requirements and discover pre-verified candidates
- **Cultural fit matching** through archetype-based assessments (Innovator, Collaborator, Analyst)

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Updates (Dec 11, 2025)

### Comprehensive Employer Dashboard
- Built complete employer dashboard with 10 new pages under `/employer/` routes:
  - Dashboard: KPI widgets showing active jobs, applicants, AI matches
  - Job Posts: Job creation with AI-generated descriptions, listing management
  - AI Matches: Candidate matching with skill scores and cultural fit
  - Pipeline: Kanban-style recruitment pipeline with drag-and-drop
  - Interview Assistant: AI-powered interview question generator
  - Insights: Digital twin visualization for candidates
  - Messages: Communication center (placeholder)
  - Company Profile: Company information management
  - Team: Team member management
  - Settings: Account settings

- Created EmployerLayout component with responsive sidebar navigation
- Added comprehensive employer API routes (`/api/employer/*`)
- Storage interface extended to support full job posting fields
- All pages use modern teal-white theme consistent with platform design

## Previous Updates (Dec 10, 2025)

### Theme Migration: Purple to Teal
- Migrated entire application from purple theme to modern teal-white theme
- Updated all 15+ pages and components with teal color palette
- Primary color: `hsl(174, 72%, 40%)` / `#14b8a6`
- Updated design_guidelines.md with complete teal theme specification
- Consistent branding across Header, Landing, Dashboard, and all feature pages

### Comprehensive Career Digital Twin System
- Created `CareerDigitalTwinFull` type in shared/digitalTwinTypes.ts with 15+ sections
- Added LLM embeddings support for semantic search and matching
- Built complete AI routes system (server/aiRoutes.ts) with:
  - Digital twin CRUD operations
  - Sync webhooks for GitHub, LinkedIn, and assessment platforms
  - LLM-based matching endpoints (/ai/match, /ai/skill-gap, /ai/career-path)

### New UI Pages
- Career Digital Twin detail view with real-time status indicators
- AI Insights dashboard with career recommendations
- Job Matches page with compatibility scores
- Career Plan page with goal tracking
- Settings page with integration management

### Real-Time Status Indicators
- Green/yellow/gray dots for sync status on Career Twin page
- Integration status cards with connected/disconnected states
- Animate-pulse effect for active connections

## Previous Updates (Dec 4, 2025)

### CV Parser Improvements
- Fixed Gemini model reference to use `gemini-2.0-flash` (stable model)
- Added schema transformation layer to map AI output to form structure
- Added safe number parsing for AI string outputs (years of experience, certification years)
- Added discipline validation (only accepts mechanical/electrical/architectural/structural)
- Invalid disciplines from AI are dropped to prevent form validation errors

### Visual Progress Indicator
- Created `CareerDigitalTwinProgress` component with animated progress ring
- Shows completeness percentage with motivational messages
- Displays checklist of required sections (personal info, contact, title, discipline, experience, skills, certifications, projects)
- 0 years of experience is now valid (for newcomers/students)
- Progress ring uses teal theme colors to match design system

### AI/LLM Cost Analysis (vLLM vs Gemini API)

**Current Setup (Gemini API):**
- Google Gemini 2.0 Flash: $0.075/1M input tokens, $0.30/1M output tokens
- Estimated cost at current scale: $100-150/month
- Includes retry logic with exponential backoff for rate limiting

**Self-Hosted vLLM Analysis:**
For CV parsing (similar quality to Gemini):
- **Minimum viable**: 7B model (Mistral/Llama) on single A100 40GB
  - GPU cost: ~$1,100-1,600/month on budget providers (Lambda, RunPod)
  - Alternative: DataCrunch A100 80GB @ $0.99/hr = $720/month
- **Production-grade**: 70B model (Llama 3) on 4x A100/H100
  - GPU cost: $4,000-7,500/month
  - Higher accuracy but 10x more expensive

**Recommendation**: 
Stay with Gemini API unless processing >50,000 CVs/month. At current scale, Gemini is 10-100x cheaper than self-hosting. Consider vLLM only when:
1. Gemini costs exceed $1,000/month (break-even point)
2. Need on-premise data processing for compliance
3. Processing volume justifies dedicated infrastructure

**Alternative cost optimization:**
- Use Gemini 2.0 Flash Lite for initial parsing (50% cheaper)
- Cache parsed CVs to avoid re-processing
- Batch CV parsing during off-peak hours

## Previous Updates (Nov 22, 2025)

### Session-Based Authentication (PRODUCTION FIX)
Fixed authentication persistence in published/production deployments:

**Problem:** Authentication worked in development preview but failed in published version due to missing proxy trust configuration.

**Solution:**
- Added `app.set('trust proxy', 1)` - Critical for production deployments behind load balancers/reverse proxies
- Configured PostgreSQL session storage with connect-pg-simple
- Sessions persist for 30 days with secure, httpOnly cookies
- Frontend checks session on mount and handles logout properly

**Technical Details:**
- Production deployments run behind reverse proxies that forward requests
- Without `trust proxy`, Express can't detect HTTPS correctly
- This causes secure cookies to be rejected by browsers
- Session data stored in PostgreSQL `session` table for persistence across server restarts

### Role-Based Navigation and User Journeys
Implemented complete user journey separation with role-based navigation:

**Public Pages (Pre-Authentication):**
- Landing page with role selection
- About page with pitch deck content (problem, solution, target market, founder)
- Contact page with contact form and company information

**Talent Journey (Post-Authentication):**
- Dashboard: Career digital twin management, CV upload, skill assessments
- Courses: Professional development catalog with badges and certifications
- Matched Positions: AI-powered job matching with compatibility scores
- Challenges & Competitions: Industry challenges for skill verification and badges

**Employer Journey (Post-Authentication):**
- Open Positions: Job posting management and applicant tracking
- Team Management: Current team profiles for cultural fit matching
- Talent Pool: Browse verified digital twins with search and filtering

**Navigation Logic:**
- Header dynamically shows role-appropriate menu items
- Public users see: Home, About, Contact
- Talent users see: Dashboard, Courses, Matched Positions, Challenges
- Employer users see: Open Positions, Team, Talent Pool

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: React Query (@tanstack/react-query) for server state, local component state for UI
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system featuring purple primary color (#8c52ff)
- **Typography**: Poppins for body text, DM Sans for headings

**Design Philosophy**: Modern, clean white theme with purple accents. Professional aesthetic targeting AEC industry professionals. Component-based architecture with reusable UI elements.

**Key Pages**:
- Landing page with role selection (Talent vs Employer)
- Talent Dashboard for profile management and skill assessments
- Employer Dashboard for job posting and candidate discovery

### Backend Architecture

**Framework**: Express.js with TypeScript
- **API Pattern**: RESTful endpoints under `/api` namespace
- **File Upload**: Multer middleware for handling Revit file uploads (.rvt, .rfa files up to 50MB)
- **Authentication**: Custom implementation with bcrypt for password hashing
- **Session Management**: Stateless approach with credentials passed via fetch requests

**Server Structure**:
- `server/index.ts`: Main Express server setup with middleware
- `server/routes.ts`: API route definitions for auth, profiles, assessments, and job matching
- `server/storage.ts`: Data access layer abstracting database operations
- `server/vite.ts`: Development server integration with HMR

### Data Storage

**ORM**: Drizzle ORM with PostgreSQL dialect
- **Database**: PostgreSQL (configured via DATABASE_URL environment variable)
- **Connection**: postgres-js driver for serverless-compatible connections (@neondatabase/serverless)

**Schema Design** (shared/schema.ts):
- `users`: Authentication and role information (talent/employer)
- `profiles`: Common profile data with cultural archetype
- `talent_data`: Talent-specific data including:
  - `verifiedSkills` (JSONB): Skill verification status and scores
  - `cvFileUrl`: URL to uploaded CV file
  - `careerDigitalTwin` (JSONB): Comprehensive professional profile including:
    - personal_info (name, nationality, location, contact)
    - professional_summary (title, discipline, experience, availability)
    - skills (technical_skills by category, soft_skills)
    - certifications, projects, career_preferences
    - digital_twin_metadata (version, last_updated, is_complete)
- `employer_data`: Company information for employer profiles
- `assessment_sessions`: Tracks skill assessment attempts with status, timing, and file submissions
- `job_postings`: Employer requirements with skill matching capability

**Data Patterns**:
- UUID primary keys with PostgreSQL's gen_random_uuid()
- JSONB for flexible skill verification and career digital twin data structures
- Array fields for skills lists
- Timestamp tracking for created/updated records

### External Dependencies

**Third-Party Services**:
- **Google Gemini AI**: AI-powered CV parsing using Gemini 2.0 Flash model
  - Configured with GOOGLE_API_KEY environment variable
  - CV text extraction via pdf-parse library for PDFs
  - Structured data extraction and discipline classification
  - Service layer: `server/cvParser.ts`
- **Supabase**: Configured for authentication integration (currently set up but auth flow uses custom Express endpoints)
  - Client initialized in `shared/supabase.ts`
  - Storage helpers prepared for future file storage migration
  - Currently using local file storage via Multer instead

**Key Libraries**:
- **Radix UI**: Accessible component primitives (@radix-ui/react-*)
- **React Hook Form**: Form handling with Zod validation (@hookform/resolvers)
- **Tailwind CSS**: Utility-first styling with custom configuration
- **Drizzle Kit**: Database migrations and schema management
- **Class Variance Authority**: Variant-based component styling

**Build & Development**:
- **Vite**: Frontend build tool with HMR
- **esbuild**: Server bundling for production
- **tsx**: TypeScript execution for development

**File Storage**: 
- **CV Files**: Multer disk storage to `uploads/cv-files/` directory, served via Express static middleware
- **Assessment Files**: Multer memory storage for Revit files (.rvt, .rfa)
- **Future**: Supabase Storage bucket integration prepared for both CV and assessment files

**Career Digital Twin Flow** (NEW):
1. Talent uploads CV via drag-and-drop or button (PDF, DOC, DOCX up to 10MB)
2. **AI CV Parsing** (optional, enabled by default):
   - Uses pdf-parse library to extract text from PDF files
   - Google Gemini 2.0 Flash analyzes extracted text and structures it into career digital twin format
   - Auto-fills: personal info, contact, professional summary (with discipline classification), work experience, education, certifications, skills, projects, languages, and career preferences
   - Discipline auto-classified as: mechanical/electrical/architectural/structural/other based on career field
3. CV stored to local filesystem and URL saved to database
4. Talent reviews and edits comprehensive digital twin form (pre-populated if AI parsing enabled):
   - Personal information and contact details
   - Professional summary with discipline selection
   - Skills categorized by domain
   - Certifications and project history
   - Career preferences
5. System checks completeness based on required fields (name, title, discipline)
6. Discipline field determines eligibility for Revit skill assessments

**Skill Assessment Flow**:
1. Conditional on discipline: Only shown to talent with mechanical/electrical/architectural/structural designation
2. Talent initiates 90-minute timed assessment
3. Downloads Revit project file (placeholder ZIP in current implementation)
4. Uploads completed .rvt/.rfa file before timer expires
5. Submission stored with session tracking
6. Review process updates verified_skills JSONB with score and status

**Matching Algorithm**:
- Skills-based matching comparing required skills arrays
- Experience threshold filtering
- Cultural archetype alignment (separate assessment)
- Results ranked by match quality