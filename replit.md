# FoodOrder System

## Overview

FoodOrder is a full-stack web application for managing food orders in corporate environments. The system provides separate interfaces for employees to place orders and administrators to manage orders, users, and organizations. Built with React frontend, Express.js backend, and PostgreSQL database using Drizzle ORM.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **State Management**: TanStack React Query for server state, React Context for authentication
- **Routing**: Wouter for client-side routing
- **Forms**: React Hook Form with Zod validation
- **Build Tool**: Vite with custom configuration for development and production

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Session Management**: Express sessions with PostgreSQL store
- **API Design**: RESTful endpoints with JSON responses
- **Validation**: Zod schemas for request validation
- **Development**: Hot reload with tsx for development server

### Database Design
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Centralized schema definitions in shared directory
- **Migration**: Drizzle Kit for database migrations
- **Connection**: Neon serverless PostgreSQL with connection pooling

## Key Components

### Authentication System
- Role-based access control (admin/user roles)
- Organization-based user authentication
- Employee ID and password authentication
- Session persistence with localStorage
- Automatic role-based routing

### User Management
- Organization hierarchy with multiple pickup locations
- Employee registration with organization assignment
- Admin interface for user management
- Bulk user operations support

### Order Management
- Multi-step order creation process
- Order status tracking (pending, confirmed, preparing, ready, completed, cancelled)
- Admin order management dashboard
- Order item management with menu integration

### Organization Management
- Organization creation and management
- Multiple pickup locations per organization
- Organization-specific user assignment
- Location-based order fulfillment

## Data Flow

1. **User Authentication**: Users log in through organization selection and employee credentials or admin login
2. **Order Creation**: Authenticated users select meal types, locations, and place orders
3. **Order Processing**: Admins view and update order statuses through management interface
4. **Order Fulfillment**: QR code system for order pickup verification
5. **Reporting**: Admin dashboard provides order analytics and reporting features

## External Dependencies

### Frontend Dependencies
- **UI Components**: Radix UI primitives with shadcn/ui wrapper
- **Icons**: Lucide React for consistent iconography
- **Date Handling**: date-fns for date manipulation
- **Form Validation**: Zod with React Hook Form resolvers
- **HTTP Client**: Fetch API with TanStack React Query

### Backend Dependencies
- **Database**: @neondatabase/serverless for PostgreSQL connection
- **ORM**: drizzle-orm with drizzle-kit for migrations
- **Session Store**: connect-pg-simple for PostgreSQL session storage
- **WebSocket**: ws library for Neon database connections
- **Development**: tsx for TypeScript execution, esbuild for production builds

### Development Tools
- **Build**: Vite with React plugin and runtime error overlay
- **TypeScript**: Strict configuration with path mapping
- **Linting**: ESNext module system with bundler resolution
- **Replit Integration**: Cartographer plugin for development environment

## Deployment Strategy

### Development Environment
- **Runtime**: Node.js 20 with Replit modules
- **Database**: PostgreSQL 16 with auto-provisioning
- **Development Server**: Vite dev server with Express API proxy
- **Hot Reload**: Full-stack hot reload with file watching

### Production Build
- **Frontend**: Vite production build with static asset optimization
- **Backend**: esbuild bundle with ESM format and external packages
- **Database**: Drizzle migrations with environment-based configuration
- **Deployment**: Replit autoscale with build and run commands

### Configuration Management
- **Environment Variables**: DATABASE_URL for database connection
- **Build Scripts**: Separate development and production workflows
- **Asset Handling**: Vite handles frontend assets, Express serves API
- **Session Security**: Secure session configuration with PostgreSQL persistence

## Changelog

```
Changelog:
- June 27, 2025. Initial setup
- June 27, 2025. Полная реализация управления пользователями:
  * Обновлена схема БД с полями fullName, email для пользователей
  * Реализован полный CRUD для пользователей с реальными данными из PostgreSQL
  * Добавлено редактирование пользователей через модальное окно
  * Каскадное удаление пользователей с их заказами
  * Расширенный поиск по всем полям пользователя
  * Фильтрация по статусу пользователей
  * API endpoints: GET, POST, PUT, DELETE /api/users
- June 27, 2025. Исправлена система входа администраторов:
  * Создан отдельный API endpoint /api/admin/login для администраторов
  * Восстановлен аккаунт администратора в базе данных
  * Исправлен frontend для использования правильного endpoint
  * Разделены логика входа для обычных пользователей и администраторов
- June 27, 2025. Сделано поле email необязательным:
  * Обновлена схема валидации для поддержки пустых значений email
  * Исправлены формы создания и редактирования пользователей
  * Добавлены метки "(необязательно)" в интерфейсе
  * Корректная обработка null значений в базе данных
- June 27, 2025. Завершена система управления заказами:
  * Создано базовое меню с позициями завтрака, обеда и ужина
  * Реализована полная административная панель заказов с реальными данными
  * Добавлено интерактивное изменение статусов заказов через выпадающие списки
  * API endpoints для обновления статуса: PUT /api/admin/orders/:id/status
  * Интеграция с PostgreSQL для отслеживания изменений статусов
  * Система отображает реальные заказы вместо mock данных
- June 27, 2025. Исправлена ошибка создания пользователей:
  * Обновлена валидация email для поддержки z.union([z.string(), z.null()]).optional()
  * Исправлена регистрация в Screen.tsx для отправки всех обязательных полей
  * Добавлены поля fullName, organizationId, employeeId в запрос регистрации
  * Система регистрации полностью функциональна с null значениями email
- June 27, 2025. Реализована массовая загрузка пользователей из JSON:
  * Создан API endpoint POST /api/users/bulk-upload для массовой загрузки
  * Автоматическое создание организаций из поля "Организация" в JSON
  * UI компонент загрузки файлов в административной панели пользователей
  * Модальное окно с детальными результатами загрузки и статистикой
  * Поддержка формата: [{"ТабельныйНомер": "XXX", "Организация": "YYY", "ФИО": "ZZZ"}]
  * Генерация кодов организаций и временных паролей для новых пользователей
- June 27, 2025. Исправлена проблема с загрузкой больших JSON файлов:
  * Увеличен лимит размера запросов Express до 50MB для поддержки больших файлов
  * Исправлена ошибка "request entity too large" при массовой загрузке
  * Подтверждено корректное отображение организаций в таблице пользователей
  * Все связи между пользователями и организациями работают правильно
- June 27, 2025. Реализована система установки пароля для новых пользователей:
  * API endpoints: POST /api/check-employee для проверки табельного номера
  * API endpoints: POST /api/set-password для установки нового пароля
  * Автоматическое определение пользователей с временными паролями "temp123"
  * UI формы для проверки табельного номера и установки пароля
  * Плавный переход от проверки номера к установке пароля и входу в систему
  * Интеграция с существующей системой аутентификации
- June 27, 2025. Исправлена проблема входа пользователя с табельным номером 00019:
  * Обновлен API /api/check-employee для обязательного указания организации
  * Устранен конфликт с дублирующими табельными номерами из разных организаций
  * Добавлен выбор организации в форму проверки нового пользователя
  * Система корректно различает пользователей с одинаковыми номерами
  * Протестирована установка пароля и успешный вход для всех пользователей
- June 27, 2025. Реализована автоматическая проверка статуса пользователя и исправлено сохранение изменений:
  * Создан API /api/check-user-exists для автоматической проверки статуса при вводе
  * Кнопка входа динамически меняется между "Войти", "Зарегистрироваться" и "Установить пароль"
  * Добавлены цветовые индикаторы статуса пользователя (зеленый/оранжевый/синий)
  * Поле пароля показывается только для существующих пользователей с установленным паролем
  * Исправлена ошибка сохранения изменений в карточке пользователя (конфликт username)
  * Обновление пользователя теперь корректно исключает username из обновляемых полей
- October 6, 2025. Исправлены проблемы развертывания (deployment fixes):
  * Добавлено комплексное логирование запуска сервера для диагностики проблем
  * Реализована валидация подключения к базе данных при старте приложения
  * Добавлен endpoint /api/health для мониторинга состояния приложения
  * Улучшена обработка ошибок при инициализации сервера
  * Исправлен API /api/login для возврата полных данных пользователя (organizationId, fullName, employeeId)
  * Исправлен выбор места получения заказа - теперь загружается из организации пользователя
- October 6, 2025. Реализована система получения заказов с QR-кодами:
  * Добавлена кнопка "Получить {Тип заказа}" для каждого заказа на странице "Мои заказы"
  * Создано модальное окно с автоматически заполненными данными заказа
  * Генерация QR-кодов по стандарту ISO/IEC 18004 с уровнем коррекции H
  * QR-код содержит полную информацию: ФИО, табельный номер, организация, номер заказа, тип заказа, дата, место получения
  * Размер QR-кода 512px для максимальной читаемости при сканировании
  * Отображение списка данных, закодированных в QR-коде, для удобства проверки
```

## User Preferences

```
Preferred communication style: Simple, everyday language.
```