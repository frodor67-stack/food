# FoodOrder System

## Overview
FoodOrder is a full-stack web application designed for corporate food order management. It provides distinct interfaces for employees to place orders and for administrators to manage orders, users, and organizations. The system aims to streamline corporate food logistics through role-based access control, multi-step order creation, status tracking, comprehensive user/organization management, and a specialized operator interface for order pickup. Its primary purpose is to enhance efficiency and user experience in corporate meal management.

## User Preferences
- **Communication Style**: Clear and direct.
- **Coding Style**: Focus on maintainable and scalable solutions.
- **Workflow**: Iterative development with clear objectives for each step.
- **Interaction**: Provide comprehensive solutions; only ask for clarification if absolutely necessary.
- **General Working Preferences**:
    - Prioritize security improvements, especially regarding authentication.
    - Implement robust validation on both frontend and backend.
    - Ensure new features are integrated seamlessly without regressing existing functionality.
    - Validate all changes and additions thoroughly.

## System Architecture

### UI/UX Decisions
-   **Frontend Framework**: React with TypeScript.
-   **Styling**: Tailwind CSS with `shadcn/ui` components.
-   **Forms**: React Hook Form with Zod for validation.
-   **State Management**: TanStack React Query for server state, React Context for authentication.
-   **Routing**: Wouter for client-side routing.
-   **Icons**: Lucide React.
-   **User Avatars**: Initials from full name.
-   **Admin Interface Navigation**: Unified sidebar layout.
-   **SuperAdmin Interface**: Sidebar-based with purple branding.
-   **Admin Lists Pagination**: 25 records per page with search integration.

### Technical Implementations
-   **Backend Framework**: Express.js with TypeScript.
-   **Database**: PostgreSQL, managed via Drizzle ORM.
-   **API Design**: RESTful endpoints returning JSON.
-   **Authentication**: Role-based access (SuperAdmin, Admin, Operator, Supplier, Accountant, User) with organization-based authentication. Login via employee ID and password, session persistence via `localStorage`. Supplier role has configurable read-only access to reports. Accountant role has organization-filtered access to summary reports.
-   **User Management**: Hierarchical organizations, global pickup locations, bulk user operations via JSON upload, full CRUD for all roles. Employee ID normalization (e.g., "ЗК-0003018" → "3018"). Uniqueness enforced for `employee_id` and `employee_code`. User profiles store preferred menu choice (Russian/Turkish) which persists across sessions and pre-fills order creation form.
-   **Order Management**: Multi-step order creation with dual-menu system (Russian and Turkish), "Confirmed" and "Issued" statuses, admin panel, menu integration. Users select preferred menu (saved in profile) and single meal type per order. Orders track `menuLanguage` (russian/turkish) for detailed reporting and analytics.
-   **Order Deletion**: Time-restricted order deletion (before 8:00 AM on pickup day only). Users can delete only their 'confirmed' orders. Admins can delete any 'confirmed' orders. 'Picked_up' orders cannot be deleted by anyone. All deletions logged in `audit_logs` with full context (orderId, mealType, date, status, deletedBy). Deletion UI in both MyOrders and AdminOrders with AlertDialog confirmation.
-   **Reporting System**: Comprehensive reports (Detailed and Summary formats) with Excel export, supporting hierarchical grouping and subtotals. All reports split meal types by menu language (Russian/Turkish) showing 8 columns: breakfast RU/TR, lunch RU/TR, dinner RU/TR, night RU/TR. Reports automatically filtered based on operator/supplier/accountant permissions (`allowedLocationIds`, `allowedMealTypes`, `allowedOrganizationIds`, `allowedPickupLocationIds`). Operator reports include date range selector for flexible period filtering.
-   **Organization Management**: Creation and management of organizations. Pickup locations are global.
-   **QR Code System**: Generation of ISO/IEC 18004 QR codes for order verification. Unique, permanent QR code per employee. `html5-qrcode` for scanning. Supports various QR code formats and normalizes employee IDs.
-   **Operator Interface**: Dedicated interface with multi-meal period support (`allowedMealTypes`). Operators see orders for authorized meal types and locations, can search by ID or QR code, and issue orders. All operator reports (Summary, Detailed, Organization) support date range selection (startDate/endDate) and show Russian/Turkish menu breakdown. Summary report displays 10 columns (Total + 8 meal type splits). Organization report shows 8 meal type columns per company with Excel export. Detailed report includes Menu column showing RU/TR designation.
-   **Audit Logging System**: Tracks critical user actions in a `audit_logs` table, accessible via SuperAdmin interface.
-   **Database Backup & Restore**: SuperAdmins can export/import database to/from JSON, including version control and validation to prevent duplicates.
-   **Internationalization**: Full multi-language support (Russian, English, Turkish) with dynamic date localization. Language persists across sessions.
-   **Mass QR Code Printing**: Dialog for batch generation and printing of QR codes for employees across organizations. Includes Zod validation, access control, audit logging, print settings (size, layout), and preview.
-   **FTP Employee Synchronization**: Automated employee data synchronization from external FTP server. JSON file format parsing with support for fields: ТабельныйНомер (employee_id), Организация (organization), ФИО (full name), ФизическоеЛицоКод (employee_code). Auto-creates organizations if not found. Updates existing employees by employee_code (organization only), creates new employees with default password "123456". Configurable cron schedule, FTP credentials, notification email. Tracks sync history (added/updated counts, errors) in `sync_logs` table. SuperAdmin interface for settings management, connection testing, manual sync trigger, and history viewing. Email notifications sent after each sync via SMTP.

### System Design Choices
-   **Database ORM**: Drizzle ORM with PostgreSQL dialect and Drizzle Kit for migrations.
-   **Session Management**: Express sessions with PostgreSQL store (`connect-pg-simple`).
-   **Validation**: Zod schemas for frontend and backend.
-   **Development Workflow**: Vite for frontend, `tsx` for backend hot reloading, `esbuild` for production backend builds.
-   **Deployment Strategy**: Node.js 20, PostgreSQL 16, Vite dev server with Express API proxy.
-   **Configuration Management**: Environment variables.
-   **Health Monitoring**: `/api/health` endpoint, server startup logging, database connection validation.

## External Dependencies

-   **UI Components**: Radix UI primitives.
-   **Date Handling**: `date-fns`.
-   **HTTP Client**: Fetch API, integrated with TanStack React Query.
-   **QR Scanner**: `html5-qrcode`.
-   **Excel Export**: `exceljs`.
-   **FTP Client**: `basic-ftp` for FTP protocol operations.
-   **Cron Scheduler**: `node-cron` for scheduled tasks.
-   **Email**: `nodemailer` for SMTP email notifications.
-   **Database Driver**: `@neondatabase/serverless`.
-   **ORM**: `drizzle-orm`, `drizzle-kit`.
-   **Session Store**: `connect-pg-simple`.
-   **WebSocket**: `ws` library.
-   **Build Tool**: Vite.
-   **Replit Integration**: Cartographer plugin.