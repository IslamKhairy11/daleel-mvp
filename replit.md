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
- **AI Matching Algorithm**: A weighted scoring algorithm (Technical Skills: 35%, Experience Relevance: 30%, Culture Fit: 25%, Career Goals: 10%) powered by Google Gemini API for evaluating candidates against job postings.
- **Role-Based User Journeys**: Separated experiences for public users, talent, and employers, with distinct dashboards and navigation tailored to their roles.
- **Skill Assessment Flow**: Discipline-conditional, timed assessments for Revit skills, where talent downloads a project, completes it, and uploads the result for verification.

### System Design Choices
- **Database**: PostgreSQL with Drizzle ORM for schema management and `postgres-js` for connections.
- **Data Patterns**: UUID primary keys, JSONB fields for flexible data structures (e.g., `verifiedSkills`, `careerDigitalTwin`), and timestamp tracking.
- **Authentication**: `app.set('trust proxy', 1)` is crucial for production deployments behind reverse proxies, enabling secure session management with `connect-pg-simple`.
- **Scalability (AI)**: Currently uses Google Gemini API due to cost-effectiveness at the current scale, with provisions for self-hosted vLLM if processing volume significantly increases.

## External Dependencies

-   **Google Gemini AI**: Used for LLM-powered CV parsing (Gemini 2.0 Flash) and the comprehensive AI matching algorithm. Configured via `GOOGLE_API_KEY`.
-   **PostgreSQL**: The primary database for all application data, including user profiles, job postings, skill assessments, and session management.
-   **Multer**: Node.js middleware for handling multipart/form-data, primarily used for CV file uploads (to `uploads/cv-files/`) and Revit assessment files.
-   **pdf-parse**: Library used to extract text content from PDF files for AI processing.
-   **Supabase**: Client initialized for potential future integration, specifically for authentication and file storage, though current file storage uses local disk.
-   **Radix UI**: Provides accessible, unstyled UI primitives used as a foundation for `Shadcn/ui` components.
-   **React Query**: A data-fetching library used for managing server state in the frontend.
-   **Drizzle ORM**: TypeScript ORM for interacting with the PostgreSQL database.
-   **Tailwind CSS**: A utility-first CSS framework for styling.