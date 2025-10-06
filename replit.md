# FoodOrder System

## Overview
FoodOrder is a full-stack web application designed for managing corporate food orders. It provides distinct interfaces for employees to place orders and for administrators to manage orders, users, and organizations. The system aims to streamline the food ordering process within a corporate environment, offering role-based access control and comprehensive management features.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
-   **Frontend Framework**: React with TypeScript.
-   **Styling**: Tailwind CSS, utilizing `shadcn/ui` components for a modern and consistent look.
-   **Forms**: React Hook Form with Zod for robust form validation.
-   **State Management**: TanStack React Query for server-side state, React Context for authentication.
-   **Routing**: Wouter for client-side routing.
-   **Icons**: Lucide React for consistent iconography.

### Technical Implementations
-   **Backend Framework**: Express.js with TypeScript.
-   **Database**: PostgreSQL, managed with Drizzle ORM.
-   **API Design**: RESTful endpoints returning JSON.
-   **Authentication**: Role-based access (admin/user), organization-based authentication, employee ID and password login, session persistence via `localStorage`.
-   **User Management**: Hierarchical organizations with multiple pickup locations, employee registration, administrative interface for user management, bulk user operations via JSON upload.
-   **Order Management**: Multi-step order creation, tracking of order statuses (pending, confirmed, preparing, ready, received, cancelled), admin order dashboard, menu integration.
-   **Organization Management**: Creation and management of organizations, multiple pickup locations per organization, user assignment to organizations, location-based order dispatch.
-   **QR Code System**: Generation of ISO/IEC 18004 standard QR codes for order pickup verification, containing comprehensive order details.

### System Design Choices
-   **Database ORM**: Drizzle ORM with PostgreSQL dialect, centralized schema definitions, Drizzle Kit for migrations.
-   **Session Management**: Express sessions with PostgreSQL store (`connect-pg-simple`).
-   **Validation**: Zod schemas for request validation on both frontend and backend.
-   **Development Workflow**: Vite for frontend builds, `tsx` for backend development with hot reloading, `esbuild` for production backend builds.
-   **Deployment Strategy**: Node.js 20 runtime, PostgreSQL 16, Vite dev server with Express API proxy, full-stack hot reloading. Production builds involve optimized static assets for frontend and bundled backend.
-   **Configuration Management**: Environment variables for database connections, separate build scripts for dev/prod, secure session configuration.
-   **Health Monitoring**: `/api/health` endpoint for application status, comprehensive server startup logging, database connection validation on startup.

## External Dependencies

### Frontend Dependencies
-   **UI Components**: Radix UI primitives.
-   **Date Manipulation**: `date-fns`.
-   **HTTP Client**: Fetch API integrated with TanStack React Query.

### Backend Dependencies
-   **Database Driver**: `@neondatabase/serverless` for PostgreSQL connections.
-   **ORM**: `drizzle-orm`, `drizzle-kit`.
-   **Session Storage**: `connect-pg-simple`.
-   **WebSocket**: `ws` library.

### Development Tools
-   **Build Tool**: Vite (with React plugin).
-   **TypeScript**: Strict configuration.
-   **Linting**: ESNext module system.
-   **Replit Integration**: Cartographer plugin.