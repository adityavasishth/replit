# Kids Story Generator

## Overview

A private, family-focused web application that generates personalized, age-appropriate illustrated PDF storybooks for children. Parents input child details (name, age, interests) along with a theme or behavioral challenge, and the system creates a complete story with AI-generated illustrations and parent guidance notes. Optimized for children under age 7, particularly targeting 5-6 year olds.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Animations**: Framer Motion for smooth transitions
- **Celebrations**: canvas-confetti for success effects
- **Build Tool**: Vite with custom Replit plugins

The frontend follows a component-based architecture with:
- Form-driven UI in `StoryForm.tsx` for story input
- Progress tracking via job polling mechanism
- Success page with PDF download capability

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: Type-safe API routes defined in `shared/routes.ts` using Zod schemas
- **Async Processing**: Job-based architecture for long-running story generation
  - Jobs are stored in-memory via `jobStore` in `storage.ts`
  - Frontend polls `/api/stories/job/:jobId` for status updates

### Story Generation Pipeline
1. Parent submits story parameters via form
2. Server creates a job and returns job ID immediately (202 response)
3. Background process generates story text via LLM
4. AI generates illustrations for each page using OpenAI's image generation
5. PDFKit compiles text and images into downloadable PDF
6. Job status updated throughout for progress tracking

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema**: Stories table stores child details, theme, and generated story content as JSONB
- **Session**: connect-pg-simple for session management (if needed)

### Shared Code
The `shared/` directory contains:
- `schema.ts`: Database schemas and TypeScript types
- `routes.ts`: API route definitions with Zod validation
- Type definitions shared between frontend and backend

## External Dependencies

### AI Services
- **OpenAI API**: Used for both text generation (story content) and image generation (illustrations)
  - Configured via `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL`
  - Image model: `gpt-image-1`
  - Supports Replit AI Integrations

### Database
- **PostgreSQL**: Primary data store
  - Connection via `DATABASE_URL` environment variable
  - Drizzle ORM for type-safe queries
  - Migrations stored in `/migrations` directory

### PDF Generation
- **PDFKit**: Server-side PDF creation with embedded images and text

### Batch Processing
- **p-limit / p-retry**: Rate limiting and retry logic for AI API calls
- Located in `server/replit_integrations/batch/`

### Key NPM Packages
- Frontend: React, TanStack Query, Radix UI primitives, Tailwind CSS
- Backend: Express, Drizzle ORM, PDFKit, OpenAI SDK
- Shared: Zod for validation, drizzle-zod for schema generation