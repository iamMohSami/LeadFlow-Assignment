# Replit Configuration

## Overview

This is a property lead management CRM application built for real estate professionals to capture, list, and manage buyer leads. The system provides comprehensive lead tracking with property preferences, contact details, and conversion management capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript running on Vite for fast development
- **Routing**: Wouter for lightweight client-side routing
- **UI Library**: shadcn/ui components built on Radix UI primitives with Tailwind CSS
- **State Management**: TanStack Query for server state management and caching
- **Form Handling**: React Hook Form with Zod validation for type-safe forms
- **Styling**: Tailwind CSS with custom design tokens and CSS variables

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **API Pattern**: RESTful API with structured endpoints for CRUD operations
- **Validation**: Zod schemas shared between frontend and backend
- **Error Handling**: Centralized error handling with proper HTTP status codes
- **Rate Limiting**: Simple in-memory rate limiting for API protection

### Authentication System
- **Provider**: Replit Auth with OpenID Connect (OIDC)
- **Session Management**: Express sessions with PostgreSQL session store
- **Strategy**: Passport.js with OpenID Connect strategy
- **Security**: HTTP-only cookies with secure session handling

### Data Storage
- **Database**: PostgreSQL with Neon as the serverless provider
- **ORM**: Drizzle ORM for type-safe database queries and migrations
- **Schema Design**: Structured tables for users, buyers, buyer history, and sessions
- **Data Types**: Strong typing with enums for standardized values (city, property type, status, etc.)

### Data Model Structure
- **Buyers Table**: Core lead data with contact info, property preferences, budget, timeline, and status
- **Buyer History Table**: Audit trail tracking all changes to buyer records
- **Users Table**: User profile data for Replit Auth integration
- **Sessions Table**: Secure session storage for authentication state

### API Design
- **Endpoints**: RESTful structure with `/api/buyers` for CRUD operations
- **Filtering**: Query parameter-based filtering for search, city, property type, status, timeline
- **Pagination**: Cursor-based pagination with configurable page sizes
- **Bulk Operations**: CSV import/export functionality with validation
- **Authentication**: Protected routes requiring valid session

### Import/Export System
- **CSV Import**: Bulk lead import with validation and error reporting (max 200 rows)
- **CSV Export**: Flexible export with filtering options and field selection
- **Validation**: Client-side and server-side validation for data integrity
- **Error Handling**: Detailed error reporting for failed imports

### Development Environment
- **Build Tool**: Vite with React plugin for fast HMR
- **TypeScript**: Strict type checking across the entire codebase
- **Path Aliases**: Configured aliases for clean imports (@/, @shared/, @assets/)
- **Development Plugins**: Runtime error overlay, cartographer, and dev banner for Replit

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **PostgreSQL**: Primary database with ACID compliance and strong consistency

### Authentication Services
- **Replit Auth**: OAuth 2.0/OpenID Connect provider for user authentication
- **Passport.js**: Authentication middleware for Node.js applications

### UI Component Libraries
- **Radix UI**: Headless UI primitives for accessible components
- **Lucide React**: Icon library with consistent design system
- **TailwindCSS**: Utility-first CSS framework for rapid styling

### Form and Validation
- **React Hook Form**: Performant forms with minimal re-renders
- **Zod**: TypeScript-first schema validation library
- **@hookform/resolvers**: Integration between React Hook Form and Zod

### Development Tools
- **Drizzle Kit**: Database migration and schema management tool
- **ESBuild**: Fast JavaScript bundler for production builds
- **TSX**: TypeScript execution engine for development server

### Utility Libraries
- **date-fns**: Date manipulation and formatting utilities
- **csv-parse**: CSV parsing library for import functionality
- **clsx**: Conditional CSS class utility
- **nanoid**: URL-safe unique ID generator