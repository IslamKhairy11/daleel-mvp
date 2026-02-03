# Daleel.ai - AEC Talent Matching Platform

## Overview

Daleel.ai is a specialized talent matching platform for the Architecture, Engineering, and Construction (AEC) industry in the MENA region. It facilitates talent discovery by creating "career digital twins" through verified skills and matching them with employers based on technical abilities and cultural fit. The platform's core capabilities include enabling talent to build verified profiles with AI-powered skill assessments, allowing employers to post jobs and find pre-vetted candidates, and offering cultural fit matching via archetype-based assessments. The business vision is to streamline talent acquisition in the AEC sector, leveraging AI for efficient and accurate matching.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (February 2026)

### Streamlined Navigation
- Removed legacy features: courses, challenges, matched-positions, connectors
- Simplified talent navigation with focus on Career Twin and Skill Assessment
- Streamlined employer sidebar with core functionality only (Dashboard, Jobs, AI Matches, Pipeline, Compare)

### AI-Powered Skill Assessment
- New `/talent/skill-assessment` page with AI-generated use cases
- LLM generates real-world AEC scenarios for skill verification
- AI evaluates responses and provides confidence scores, strengths, and improvement areas
- Strengthens Career Digital Twin with verified credentials

### Daleely AI Chatbot (Employer Interface)
- LLM-powered chatbot assistant available on all employer pages
- Explainability layer: explains AI matching scores and decisions
- Data fetcher: answers questions about candidates, pipeline, and hiring metrics
- Dashboard RAG: provides actionable insights and recommendations
- Floating chat interface with suggested questions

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
