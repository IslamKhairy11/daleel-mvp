# Daleel.ai - AEC Talent Matching Platform

## Overview

Daleel.ai is a specialized talent matching platform for the Architecture, Engineering, and Construction (AEC) industry in the MENA region. It facilitates talent discovery by creating "career digital twins" through verified skills and matching them with employers based on technical abilities and cultural fit. The platform's core capabilities include enabling talent to build verified profiles with practical skill assessments (e.g., Revit L1), allowing employers to post jobs and find pre-vetted candidates, and offering cultural fit matching via archetype-based assessments. The business vision is to streamline talent acquisition in the AEC sector, leveraging AI for efficient and accurate matching.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The platform features a modern, clean teal-white theme with consistent branding across all pages, including the Header, Landing, and Employer/Talent Dashboards. It utilizes Shadcn/ui (built on Radix UI) for components, Tailwind CSS for styling, and Poppins/DM Sans for typography to achieve a professional aesthetic. Key UI elements include dynamic role-based navigation, visual progress indicators for career digital twin completeness, and an Employer Dashboard with KPI widgets, job posting, AI matches, and a Kanban-style recruitment pipeline.

### Technical Implementations
The frontend is built with React and TypeScript, using Vite for development and Wouter for routing. State management relies on React Query for server state. The backend uses Express.js with TypeScript, implementing RESTful APIs. Authentication is handled by custom implementation with bcrypt for password hashing and PostgreSQL session storage. File uploads (CVs, Revit models) are managed by Multer.

### Feature Specifications
- **Career Digital Twin System**: Comprehensive profiles (`CareerDigitalTwinFull`) with 15+ sections, supporting LLM embeddings for semantic search. It includes AI-powered CV parsing that extracts structured data, auto-fills profiles, and classifies disciplines.
- **AI Matching Algorithm**: A weighted scoring algorithm (Skills: 40%, Experience: 30%, Culture Fit: 20%, Constraints: 10%) using embedding-based similarity with optional LLM explanations.
- **Role-Based User Journeys**: Separated experiences for public users, talent, and employers, with distinct dashboards and navigation tailored to their roles.
- **Signal-Based Skill Verification**: A deterministic skill verification system that aggregates multiple signals:
  - Scenario-based assessments (50% weight): Multiple-choice AEC-specific scenarios with pre-scored options
  - Evidence submissions (30% weight): Portfolio links, certifications, and project evidence
  - Self-reported experience (20% weight): Years of experience, tools used, project count
  - Role benchmarks for comparison (BIM Manager, Structural Engineer, MEP Engineer, etc.)
  - Verified skills boost matching scores and display confidence levels (high/medium/low)
  - 12-month expiration with re-verification requirements

### AI Layer Architecture (Free & Open-Source)
The AI layer (`/ai_layer`) is a modular Python subsystem designed for CPU-first, low-memory environments. It is orchestrated by Node.js (via `server/aiMatchingService.ts`) and runs as a subprocess on port 8001.

```
ai_layer/
├── schemas/           # Typed JSON schemas (CareerDigitalTwin, JobRequest, MatchResult)
├── embeddings/        # Text → Vectors using sentence-transformers (all-MiniLM-L6-v2)
├── vector_store/      # FAISS-based local vector storage with rebuild safety
├── matching_engine/   # 100% Deterministic weighted scoring (NO LLM in scoring path)
├── llm_reasoning/     # Optional LLM explanations (Ollama/HuggingFace) - ONLY for text generation
├── culture_vectors/   # Normalized cultural assessment vectors for cosine similarity
├── explainability/    # Role-based deterministic explanation templates for AEC roles
├── audit_log/         # Structured JSON audit logging (ai_layer/logs/audit.jsonl)
├── config.py          # Feature flags and weights configuration
└── api.py             # FastAPI endpoints
```

**Key Principles:**
- 100% Deterministic Scoring: LLMs are NEVER used in the scoring path - only for optional text explanations
- FAISS Rebuild Safety: On startup, checks if index exists; if missing/corrupted, rebuilds from stored Career Digital Twins
- Feature Flags: Configurable via `ai_layer/config.py` for embeddings, culture matching, LLM explanations, FAISS, audit logging
- Role-Based Explainability: Templates for BIM Manager, Structural Engineer, MEP Engineer, Architect, Project Manager, Revit Specialist
- Audit Logging: Tracks weights, component scores, total score, model version, timestamp, duration in JSON format
- CPU-first, runs on Replit free tier

**Matching Formula:**
| Component | Weight |
|-----------|--------|
| Skills Similarity | 40% |
| Experience Match | 30% |
| Cultural Fit | 20% |
| Constraints (location, salary) | 10% |

**Node.js Integration:**
The `DeterministicMatchingService` class in `server/aiMatchingService.ts` spawns the Python AI layer as a subprocess and communicates via HTTP. It provides:
- `fromCareerDigitalTwin()`: Converts Career Digital Twin data to AI layer format
- `fromJobPosting()`: Converts job posting data to AI layer format
- `match()`: Score a single talent against a job
- `rankCandidates()`: Rank multiple talents for a job

### System Design Choices
- **Database**: PostgreSQL with Drizzle ORM for schema management and `postgres-js` for connections.
- **Data Patterns**: UUID primary keys, JSONB fields for flexible data structures (e.g., `verifiedSkills`, `careerDigitalTwin`), and timestamp tracking.
- **Authentication**: `app.set('trust proxy', 1)` is crucial for production deployments behind reverse proxies, enabling secure session management with `connect-pg-simple`.
- **AI Scalability**: Uses open-source sentence-transformers for embeddings and optional Ollama/HuggingFace for explanations. Can switch models by updating environment variables.

## External Dependencies

-   **sentence-transformers**: Python library for generating text embeddings using the all-MiniLM-L6-v2 model.
-   **FAISS**: Facebook AI Similarity Search for efficient vector storage and similarity search.
-   **Ollama/HuggingFace**: Optional LLM backends for generating human-readable explanations.
-   **Google Gemini AI**: Legacy - used for CV parsing. Can be replaced with open-source alternatives. Configured via `GOOGLE_API_KEY`.
-   **PostgreSQL**: The primary database for all application data, including user profiles, job postings, skill assessments, and session management.
-   **Multer**: Node.js middleware for handling multipart/form-data, primarily used for CV file uploads (to `uploads/cv-files/`) and Revit assessment files.
-   **pdf-parse**: Library used to extract text content from PDF files for AI processing.
-   **Supabase**: Client initialized for potential future integration, specifically for authentication and file storage, though current file storage uses local disk.
-   **Radix UI**: Provides accessible, unstyled UI primitives used as a foundation for `Shadcn/ui` components.
-   **React Query**: A data-fetching library used for managing server state in the frontend.
-   **Drizzle ORM**: TypeScript ORM for interacting with the PostgreSQL database.
-   **Tailwind CSS**: A utility-first CSS framework for styling.