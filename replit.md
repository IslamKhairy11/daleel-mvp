# Daleel.ai - AEC Talent Matching Platform

## Overview

Daleel.ai is a specialized talent matching platform for the Architecture, Engineering, and Construction (AEC) industry in the MENA region. The platform creates "career digital twins" for talent by verifying skills through practical assessments and matching them with employers based on both technical skills and cultural fit.

The application enables:
- **Talent** to create verified profiles with skill assessments (particularly Revit L1 practical modeling)
- **Employers** to post requirements and discover pre-verified candidates
- **Cultural fit matching** through archetype-based assessments (Innovator, Collaborator, Analyst)

## User Preferences

Preferred communication style: Simple, everyday language.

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
- `talent_data`: Talent-specific data including verified skills (JSONB), experience, skills array, portfolio
- `employer_data`: Company information for employer profiles
- `assessment_sessions`: Tracks skill assessment attempts with status, timing, and file submissions
- `job_postings`: Employer requirements with skill matching capability

**Data Patterns**:
- UUID primary keys with PostgreSQL's gen_random_uuid()
- JSONB for flexible skill verification data structure
- Array fields for skills lists
- Timestamp tracking for created/updated records

### External Dependencies

**Third-Party Services**:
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
- Current: In-memory with Multer (development approach)
- Prepared: Supabase Storage bucket integration for assessment files (ASSESSMENT_BUCKET constant defined)

**Assessment Flow**:
1. Talent initiates 90-minute timed assessment
2. Downloads Revit project file (placeholder ZIP in current implementation)
3. Uploads completed .rvt/.rfa file before timer expires
4. Submission stored with session tracking
5. Review process updates verified_skills JSONB with score and status

**Matching Algorithm**:
- Skills-based matching comparing required skills arrays
- Experience threshold filtering
- Cultural archetype alignment (separate assessment)
- Results ranked by match quality