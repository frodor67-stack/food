# Система FoodOrder

## Overview
FoodOrder is a full-stack web application designed for corporate food order management. It provides distinct interfaces for employees to place orders and for administrators to manage orders, users, and organizations. The system aims to streamline the corporate food ordering process by offering role-based access control and comprehensive management functionalities. Its key capabilities include multi-step order creation, status tracking, user and organization management, and a specialized operator interface for order pickup. The project's ambition is to optimize corporate food logistics, enhancing efficiency and user experience in meal management.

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
-   **Styling**: Tailwind CSS with `shadcn/ui` components for a modern and consistent look.
-   **Forms**: React Hook Form with Zod for robust validation.
-   **State Management**: TanStack React Query for server state, React Context for authentication.
-   **Routing**: Wouter for client-side routing.
-   **Icons**: Lucide React for consistent iconography.
-   **User Avatars**: Initials from full name for user avatars.
-   **Admin Interface Navigation (October 2025)**: Unified sidebar layout across all admin pages (Dashboard, Orders, Users, Organizations, Reports, ChangePassword). Logout and change password buttons are positioned in the top right corner of the main content area for easy access. Operator interface uses reusable `OperatorHeader` component with dropdown menu for consistent navigation across OperatorOrders, OperatorIssue, and OperatorProfile pages.
-   **SuperAdmin Interface (October 2025)**: Modern sidebar-based layout for all SuperAdmin pages (Users, SMTP Settings, Email Recipients, Audit Logs). Sidebar features purple branding with Shield icon, navigation buttons with active state highlighting, and compact user info display. Main content area has dedicated top bar with page title, description, and logout button in top-right corner. Consistent spacing and visual hierarchy throughout all pages.
-   **Admin Lists Pagination (October 2025)**: Both user list (AdminUsers) and order list (AdminOrders) implement pagination with 25 records per page. Pagination controls include page numbers, previous/next buttons, and display range info. Search functionality in AdminUsers works seamlessly with pagination, automatically resetting to page 1 when filters change.

### Technical Implementations
-   **Backend Framework**: Express.js with TypeScript.
-   **Database**: PostgreSQL, managed via Drizzle ORM.
-   **API Design**: RESTful endpoints, returning JSON.
-   **Authentication**: Role-based access (user/admin/operator/superadmin/supplier), organization-based authentication, login via employee ID and password, session persistence via `localStorage`. Secure password change interfaces with current password validation. Supplier role has read-only access to reports only, without navigation to other admin sections. **Supplier Access Control (October 2025)**: Granular access restrictions for suppliers configured by SuperAdmins via dedicated UI - suppliers can be restricted to specific meal types, organizations, and pickup locations. Backend enforces these restrictions on report generation by automatically normalizing empty filter arrays to supplier's allowed sets, ensuring suppliers cannot access data beyond their configured scope even with crafted requests.
-   **User Management**: Hierarchical organizations with multiple pickup locations, employee registration, administrative interface for user management, bulk user operations via JSON upload, full CRUD for users of all roles (user/admin/operator/superadmin/supplier), including SuperAdmin role for global user management. Suppliers can be created through the SuperAdmin interface with dedicated access to reports. Username normalization: all characters before the first digit greater than 0 are removed during bulk upload (e.g., "ЗК-0003018" → "3018"). Employees log in using the normalized username. **Supplier Management (October 2025)**: SuperAdmins can configure granular access restrictions for suppliers - `allowedMealTypes`, `allowedOrganizationIds`, and `allowedPickupLocationIds` fields stored in users table. Edit form shows checkboxes for meal types and multi-select checkboxes for organizations/locations when role is supplier. These restrictions automatically filter both UI options (AdminReports) and backend data (report generation endpoint).
-   **Order Management**: Multi-step order creation, simplified order statuses ("Confirmed", "Issued"), admin order management panel, menu integration. Orders for the current day can only be placed until 8:00 AM. Employee "My Orders" page displays orders from the last 7 days.
-   **Organization Management**: Creation and management of organizations, pickup locations stored in separate global `pickup_locations` table without organization binding, admin interface for CRUD operations on pickup locations, user assignment to organizations and pickup locations, location-based order routing. **Architecture Update (October 2025)**: Migrated pickup locations to global model - removed `organizationId` from `pickup_locations` table. All employees and operators now select from a shared pool of pickup locations. AdminOrganizations page has a global "Manage Pickup Locations" button for centralized location management.
-   **QR Code System**: Generation of ISO/IEC 18004 QR codes for order verification, containing full order information. Each employee has a unique, permanent QR code with personal and organizational data. QR scanner for operators using `html5-qrcode`.
-   **Operator Interface**: Dedicated interface for order pickup operators. Features include: **multiple meal period support** - operators can work on multiple meal periods simultaneously (breakfast, lunch, dinner, night shift) configured via profile settings with `allowedMealTypes` array field; order filtering based on operator's allowed periods (operators see only orders for their authorized meal types on the current date); operator profile with password change functionality and meal period selection via checkboxes (minimum 1 period required); searching employees by ID or QR code with automatic filtering by current date and operator's allowed meal types; issuing orders with status updates and delivery time tracking. Validation ensures operators always have at least one allowed meal period.
-   **User Profile**: User profile page with personal information and secure password change functionality.
-   **Audit Logging System (October 2025)**: Comprehensive audit trail tracking all critical user actions in the system. Logs stored in dedicated `audit_logs` table with fields: userId, action (login/login_failed/create_order/issue_order/create_user/update_user/delete_user), entityType (user/order/organization), entityId, status (success/error), ipAddress, userAgent, errorMessage, details (JSON), createdAt. Logging implemented via `logAuditAction` helper function in `server/audit-logger.ts`. SuperAdmin interface provides filtering by user, action, entity type, status, and date range with 50 records per page pagination. Full internationalization support for action names and UI text.
-   **Internationalization (October 2025)**: Full multi-language support across the entire application with three languages: Russian (ru), English (en), and Turkish (tr). Implementation includes:
    - **LanguageContext**: React Context providing `useLanguage()` hook for accessing current language and translation function `t()`
    - **LanguageSwitcher**: Dropdown component with flag icons for language selection, integrated into all page headers
    - **Translation Files**: Comprehensive translation dictionaries (~390 keys each) in `client/src/translations/` covering all user-facing text
    - **Dynamic Date Localization**: `date-fns` locale automatically switches based on selected language using `getDateLocale()` helper function
    - **Accessibility**: All aria-labels, titles, and screen reader text properly internationalized
    - **Persistence**: Selected language stored in localStorage and persists across sessions
    - **Coverage**: All 18 pages fully internationalized (admin, employee, operator, and login pages)
    - **Validation Messages**: Form validation errors and toast notifications use translations
    - **No Hardcoded Strings**: Complete elimination of hardcoded text in Russian, English, or Turkish - all strings dynamically loaded via `t()` function

### System Design Choices
-   **Database ORM**: Drizzle ORM with PostgreSQL dialect, centralized schema definitions, Drizzle Kit for migrations.
-   **Session Management**: Express sessions with PostgreSQL store (`connect-pg-simple`).
-   **Validation**: Zod schemas for frontend and backend request validation.
-   **Development Workflow**: Vite for frontend bundling, `tsx` for backend development with hot reloading, `esbuild` for production backend builds.
-   **Deployment Strategy**: Node.js 20 runtime, PostgreSQL 16, Vite dev server with Express API proxy, full-stack hot reloading. Production builds include optimized static frontend assets and a backend bundle.
-   **Configuration Management**: Environment variables for database connections, separate build scripts for dev/prod, secure session configuration.
-   **Health Monitoring**: `/api/health` endpoint for application status, comprehensive server startup logging, database connection validation on startup.

## External Dependencies

-   **UI Components**: Radix UI primitives.
-   **Date Handling**: `date-fns`.
-   **HTTP Client**: Fetch API, integrated with TanStack React Query.
-   **QR Scanner**: `html5-qrcode`.
-   **Database Driver**: `@neondatabase/serverless` (for PostgreSQL).
-   **ORM**: `drizzle-orm`, `drizzle-kit`.
-   **Session Store**: `connect-pg-simple`.
-   **WebSocket**: `ws` library.
-   **Build Tool**: Vite.
-   **Replit Integration**: Cartographer plugin.

## Debugging & Troubleshooting

### Operator Order Search Issues (Fixed: October 28, 2025)
**Problem**: Operators could not find and issue orders when searching by employee QR code or employee ID in production.

**Root Cause**: The `getEmployeeOrdersForPickup` method in `server/storage.ts` was filtering orders by `currentMealType` (current time-based meal period), which prevented operators from seeing orders outside the current meal period. For example, if it was lunch time, operators couldn't issue breakfast orders even if those orders existed.

**Solution Applied**: Removed the `eq(orders.mealType, currentMealType)` filter from `getEmployeeOrdersForPickup`. Now the method returns ALL confirmed orders for the current date, and filtering by operator's `allowedMealTypes` happens in the API route (`/api/operator/employee-orders/:employeeId` in `server/routes.ts`).

**Current Behavior**:
- Operators can search and issue orders for ANY meal period they are authorized for
- Orders are filtered by: current date, selected pickup location, confirmed status, and operator's allowed meal types
- Operators working on multiple meal periods can manage all their assigned periods throughout the day

### Password Change Issues (Production)
If users report that they are constantly prompted to change their password even after setting a new one, follow these steps:

**Diagnostic Logging Added (October 2025)**:
- `/api/set-password` - Logs password changes with before/after verification
- `/api/check-user-exists` - Logs password checks and needsPasswordSetup flag
- `/api/user/change-password` - Logs user password change operations
- `storage.updateUser` - Logs database update operations

**How to Diagnose**:
1. Check production logs for `[SET-PASSWORD]`, `[CHECK-USER]`, `[CHANGE-PASSWORD-USER]`, and `[STORAGE]` prefixes
2. Look for any mismatch between expected and actual passwords in the logs
3. Verify that `updateUser` returns the new password correctly
4. Check if database transactions are committing properly

**Common Issues**:
- Database connection pooling causing stale reads
- Transaction isolation level issues
- Database replication lag (if using read replicas)
- Caching at database or application level

**Password Change Logic**:
- Default password is "123456" for all new employees (set during bulk upload)
- `needsPasswordSetup = user.password === "123456"` determines if password change is required
- **Password "123456" is FORBIDDEN for user-initiated changes** - comprehensive validation on all levels:
  - **Frontend**: All password forms (EmployeeLogin, AdminChangePassword, UserProfile, OperatorProfile, AdminUsers) reject "123456"
  - **Backend**: All password endpoints (/api/set-password, /api/admin/change-password, /api/user/change-password, /api/operator/change-password, /api/register) reject "123456"
  - **Shared Schema**: `createUserWithPasswordSchema` enforces this rule for user creation via API
- Bulk upload continues to use "123456" as default password for new employees
- After setting any password OTHER than "123456", user will no longer be prompted to change password