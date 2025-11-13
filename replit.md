# Система FoodOrder

## Recent Changes

### 2025-11-13: Модуль массовой печати QR кодов
- **Новый компонент PrintQRCodes**: Диалоговое окно для массовой генерации и печати QR кодов сотрудников
- **API endpoint**: `POST /api/admin/users/batch-qr-codes` с полной валидацией и контролем доступа
- **Безопасность**: 
  - Zod-валидация запроса (userIds: массив 1-100 элементов, qrSize: 100-600px)
  - Аутентификация по userId из базы данных
  - Organization-based access: admin видит только свою организацию, superadmin - все
  - Детальное audit-логирование всех операций
- **Настройки печати**:
  - Выбор размера QR кода: 200px (малый), 300px (средний), 400px (большой), 500px (XL)
  - Макеты печати: 2, 4, 6 или 9 QR кодов на страницу
  - Пакетный выбор пользователей с фильтрацией по организациям
- **UX улучшения**:
  - Предпросмотр перед печатью
  - Empty states и индикаторы загрузки
  - Валидация на фронтенде
  - Исправленные toast-сообщения
- **Интеграция**: Добавлены кнопки "Печать QR кодов" на страницы SuperAdminUsers и AdminUsers
- **Переводы**: Полная локализация на русский, английский и турецкий языки
- **Тестирование**: Все интерактивные элементы снабжены data-testid атрибутами

### 2025-11-04: Отчеты для операторов
- **Новая страница отчетов**: Создана страница `/operator/reports` с двумя типами отчетов
- **Сводный отчет**: Автоматически загружается при входе, показывает агрегацию по разрешенным местоположениям на текущую дату
- **Детальный отчет**: Показывает список заказов по выбранному месту выдачи и текущему периоду (breakfast/lunch/dinner/night)
- **Переключение вкладок**: Удобное переключение между сводным и детальным отчетами
- **Экспорт в Excel**: Оба отчета поддерживают экспорт в формате Excel с использованием библиотеки XLSX
- **Безопасность и фильтрация**: 
  - Отчеты автоматически фильтруются по разрешенным местоположениям (`allowedLocationIds`) и типам заказов (`allowedMealTypes`) оператора
  - Фронтенд ограничивает выбор только разрешенными местами выдачи
  - Бэкенд проверяет принадлежность выбранного места выдачи к разрешенным локациям и возвращает 403 при попытке доступа к чужим данным
  - Валидация выполняется на обоих уровнях (frontend + backend) для предотвращения несанкционированного доступа
- **API endpoints**: 
  - `POST /api/operator/reports/summary` - сводный отчет с агрегацией
  - `POST /api/operator/reports/detailed` - детальный отчет по месту выдачи
- **Навигация**: Добавлена кнопка "Отчеты" на главной странице оператора

### 2025-11-04: Настройка разрешенных местоположений для операторов и выбор места выдачи
- **Новое поле в схеме**: Добавлено поле `allowedLocationIds` в таблицу `users` для хранения разрешенных местоположений операторов
- **Интерфейс SuperAdmin**: В секции "Настройки оператора" добавлены чекбоксы для выбора местоположений (locations)
- **Интерфейс оператора**: Выбор места выдачи вынесен в шапку стартовой страницы рядом с именем оператора (OperatorOrders)
- **Динамический выбор**: Оператор может выбирать место выдачи из выпадающего списка прямо в шапке
- **Гибкая настройка**: Оператор может работать с конкретными местоположениями или со всеми, если настройки не заданы

### 2025-11-03: Защита от дубликатов табельных номеров
- **Добавлены уникальные ограничения**: Поля `employee_id` и `employee_code` в таблице `users` теперь имеют `UNIQUE` constraint
- **Проверка дубликатов при импорте**: При массовой загрузке JSON проверяются дубликаты по `username`, `employeeId` и `employeeCode`
- **Проверка при редактировании**: При обновлении пользователя проверяется уникальность всех критических полей
- **Автоматическая нормализация**: Все поля очищаются от пробелов (`.trim()`) перед сохранением
- **Нормализация employeeId при поиске**: QR-коды и ручной ввод автоматически удаляют ведущие нули (0003897 → 3897)

### 2025-11-03: Исправление QR-сканера операторов
- **Нормализация табельных номеров**: При сканировании QR-кода автоматически удаляются ведущие нули
- **Улучшенное логирование**: Добавлены подробные логи в консоль браузера и на сервере для отладки
- **Поддержка разных форматов**: QR-коды работают с номерами вида "0003897", "3897", "ЗК-0003897"

## Overview
FoodOrder is a full-stack web application for corporate food order management, offering distinct interfaces for employees to order and administrators to manage orders, users, and organizations. It aims to streamline corporate food logistics through role-based access control, multi-step order creation, status tracking, comprehensive user/organization management, and a specialized operator interface for order pickup. The project's vision is to enhance efficiency and user experience in corporate meal management.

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
-   **User Avatars**: Initials from full name.
-   **Admin Interface Navigation**: Unified sidebar layout across all admin pages. Logout and change password buttons in the top right.
-   **SuperAdmin Interface**: Sidebar-based layout with purple branding, shield icon, and compact user info.
-   **Admin Lists Pagination**: Pagination with 25 records per page for user and order lists, including search integration.

### Technical Implementations
-   **Backend Framework**: Express.js with TypeScript.
-   **Database**: PostgreSQL, managed via Drizzle ORM.
-   **API Design**: RESTful endpoints, returning JSON.
-   **Authentication**: Role-based access (user/admin/operator/superadmin/supplier) with organization-based authentication. Login via employee ID, password, and session persistence via `localStorage`. Supplier role has read-only access to reports. SuperAdmins configure granular supplier access restrictions (meal types, organizations, pickup locations).
-   **User Management**: Hierarchical organizations, global pickup locations, employee registration, admin interface for user management, bulk user operations via JSON upload, full CRUD for all roles including SuperAdmin. Username normalization removes characters before the first digit greater than 0 (e.g., "ЗК-0003018" → "3018").
-   **Order Management**: Multi-step order creation, simplified order statuses ("Confirmed", "Issued"), admin panel, menu integration. Orders for current day can be placed until 8:00 AM. Employee "My Orders" displays orders from the last 7 days. Orders track menu language (`menuLanguage`) for reporting.
-   **Reporting System**: Comprehensive reporting with two formats:
    - **Detailed Reports**: Individual order listings with complete employee and organization information
    - **Summary Reports**: Location-based aggregation grouping by locations → pickup locations → meal types with Russian/Turkish variants
    - **Menu Language Tracking**: Orders track `menuLanguage` field (russian/turkish) for accurate reporting breakdown
    - **Excel Export**: Both formats export to Excel with proper formatting, hierarchical grouping, and subtotals
    - **Supplier Report Format**: SuperAdmins configure per-supplier report format preference (detailed/summary) via `supplierReportFormat` field
-   **Organization Management**: Creation and management of organizations. Pickup locations are stored globally and not bound to specific organizations. Admin interface for CRUD on pickup locations, user assignment to organizations and pickup locations.
-   **QR Code System**: Generation of ISO/IEC 18004 QR codes for order verification, containing full order information. Unique, permanent QR code for each employee. QR scanner for operators using `html5-qrcode`.
-   **Operator Interface**: Dedicated interface with multiple meal period support (breakfast, lunch, dinner, night shift) configured via profile settings (`allowedMealTypes`). Operators see only orders for their authorized meal types. Search employees by ID or QR code. Issuing orders updates status and tracks delivery time.
-   **User Profile**: Page for personal information and secure password change.
-   **Audit Logging System**: Tracks critical user actions (login, order creation/issue, user management) in a dedicated `audit_logs` table. SuperAdmin interface provides filtering and pagination for audit logs.
-   **Database Backup & Restore**: SuperAdmins can export entire database to JSON file (all tables except sessions) and import from backup. Export includes version control and timestamps. Import validates existing records to prevent duplicates, maintaining data integrity during migration.
-   **Internationalization**: Full multi-language support (Russian, English, Turkish) across the entire application using a `LanguageContext`, `LanguageSwitcher` component, comprehensive translation files, and dynamic date localization. Selected language persists across sessions.

### System Design Choices
-   **Database ORM**: Drizzle ORM with PostgreSQL dialect, centralized schema, Drizzle Kit for migrations.
-   **Session Management**: Express sessions with PostgreSQL store (`connect-pg-simple`).
-   **Validation**: Zod schemas for frontend and backend request validation.
-   **Development Workflow**: Vite for frontend, `tsx` for backend hot reloading, `esbuild` for production backend builds.
-   **Deployment Strategy**: Node.js 20, PostgreSQL 16, Vite dev server with Express API proxy, full-stack hot reloading.
-   **Configuration Management**: Environment variables for database connections, secure session configuration.
-   **Health Monitoring**: `/api/health` endpoint, server startup logging, database connection validation.

## External Dependencies

-   **UI Components**: Radix UI primitives.
-   **Date Handling**: `date-fns`.
-   **HTTP Client**: Fetch API, integrated with TanStack React Query.
-   **QR Scanner**: `html5-qrcode`.
-   **Excel Export**: `exceljs` (for advanced Excel formatting with colors, borders, and styles).
-   **Database Driver**: `@neondatabase/serverless` (for PostgreSQL).
-   **ORM**: `drizzle-orm`, `drizzle-kit`.
-   **Session Store**: `connect-pg-simple`.
-   **WebSocket**: `ws` library.
-   **Build Tool**: Vite.
-   **Replit Integration**: Cartographer plugin.