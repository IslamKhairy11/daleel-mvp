# Daleel.ai - Industry-Agnostic Career Digital Twin Platform

## Overview

Daleel.ai is an industry-agnostic talent matching platform supporting 12+ industries (technology, finance, healthcare, AEC, operations, manufacturing, retail, energy, consulting, legal, education). It creates "Career Digital Twins" (CDT) for talent and "Employer Digital Twins" (EDT) for companies, enabling evidence-based skill verification and deterministic matching with weighted signals.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (February 2026)

### V2 Platform Rebuild - Industry-Agnostic
- Expanded from AEC-only to 12 industries (technology, finance, healthcare, AEC, operations, manufacturing, retail, energy, consulting, legal, education)
- New Career Digital Twin (CDT) and Employer Digital Twin (EDT) architecture
- Upload-first skill verification (evidence artifacts, case simulations)
- Deterministic matching engine with weighted signals

### New V2 Pages
- `/talent/cdt-builder` - Career Digital Twin builder with role, work style, constraints, intent tabs
- `/talent/skill-verification` - AI-generated case simulations with upload-first verification
- `/employer/edt-builder` - Employer Digital Twin with company profile, culture, role reality
- `/employer/match-results` - AI match results with signal interpretations

### V2 API Routes (at `/api/v2/*`)
- Skill maps: `/api/v2/skill-maps/generate` - Dynamic skill map per role/industry/market
- Cases: `/api/v2/cases/generate` - 5-10 min realistic case simulations
- Evidence: `/api/v2/evidence/upload`, `/api/v2/evidence/evaluate` - Evidence submission and AI evaluation
- CDT: `/api/v2/cdt/profile` - Career Digital Twin CRUD
- EDT: `/api/v2/edt/profile`, `/api/v2/edt/role-reality` - Employer Digital Twin CRUD
- Matching: `/api/v2/matches/run`, `/api/v2/matches` - Deterministic matching with weighted signals

## System Architecture

### UI/UX Decisions
The platform features a modern, clean teal-white theme with consistent branding across all pages. It utilizes Shadcn/ui (built on Radix UI) for components, Tailwind CSS for styling, and Poppins/DM Sans for typography. Key UI elements include:
- Dynamic role-based navigation
- Visual progress indicators for career digital twin completeness
- Employer Dashboard with KPI widgets, AI Matches, and Kanban pipeline
- Daleely AI chatbot floating button on all employer pages

### Technical Implementations
- **Frontend**: React + TypeScript, Vite for dev, Wouter for routing, React Query for server state
- **Backend**: Express.js with TypeScript, RESTful APIs
- **AI Integration**: Replit AI Integrations (OpenAI-compatible) for LLM features
- **Authentication**: Custom bcrypt + PostgreSQL session storage
- **File uploads**: Multer for CVs and documents

### Feature Specifications

#### AI Skill Assessment System
- **Skill Selection**: 8 AEC skills (Revit, AutoCAD, BIM Coordination, Structural Analysis, MEP Design, Project Management, Sustainability, Clash Detection)
- **Use Case Generation**: LLM creates scenario, context, expected deliverables, evaluation criteria
- **Response Evaluation**: LLM scores response (0-1), assigns confidence level, provides feedback
- **API Routes**: `/api/ai/generate-use-case`, `/api/ai/evaluate-response`

#### Daleely Chatbot System
- **Query Processing**: `/api/ai/daleely/query` - General questions about hiring, candidates, platform
- **Match Explanation**: `/api/ai/daleely/explain-match` - Detailed explanations of AI match scores
- **Insights Generation**: `/api/ai/daleely/insights` - Actionable hiring recommendations
- **Context-Aware**: Receives current page, selected candidates, active job posting

#### Career Digital Twin System
Comprehensive profiles with 15+ sections, AI-powered CV parsing, and discipline classification.

#### Role-Based Verification
- 5 signal types: Scenario (35%), Evidence (25%), Self-report (15%), Behavioral (15%), Market Calibration (10%)
- Cultural fit scoring with normalized vectors
- Role benchmarks for AEC positions

### Key Files
- `server/aiAssessmentRoutes.ts` - AI skill assessment and Daleely chatbot endpoints
- `client/src/pages/talent/ai-skill-assessment.tsx` - Talent skill assessment UI
- `client/src/components/employer/DaleelyChatbot.tsx` - Daleely chatbot component
- `server/roleVerificationRoutes.ts` - Role-based verification API
- `server/roleBasedVerificationEngine.ts` - Verification scoring logic

### AI Layer Architecture
The platform uses Replit AI Integrations for LLM features (OpenAI-compatible, billed to credits):
- GPT-5.2 for use case generation, response evaluation, and chatbot
- No separate API key required - managed by Replit

Legacy Python AI layer (`/ai_layer`) available for deterministic matching but not currently active.

### Database Schema
- PostgreSQL with Drizzle ORM
- UUID primary keys, JSONB for flexible data (verifiedSkills, careerDigitalTwin)
- Tables: users, profiles, talentData, employerData, roles, roleSkills, culturalTraits, etc.

## External Dependencies

- **Replit AI Integrations**: OpenAI-compatible LLM access (GPT-5.2) for AI features
- **PostgreSQL**: Primary database for all application data
- **Multer**: File upload middleware for CVs
- **pdf-parse**: PDF text extraction for CV processing
- **Shadcn/ui + Radix UI**: Component library
- **React Query**: Server state management
- **Drizzle ORM**: Database ORM
- **Tailwind CSS**: Styling framework
