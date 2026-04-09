# Food Order System

Система управления заказами питания для организаций.

## 🚀 Быстрый старт

### Локальная разработка

```bash
# Установка зависимостей
npm install

# Запуск dev сервера
npm run dev
```

Подробнее: [docs/LOCAL_SERVER_SETUP.md](./docs/LOCAL_SERVER_SETUP.md)

### Развертывание

См. [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)

## 📁 Структура проекта

```
foodorder/
├── client/          # Frontend (React + TypeScript + Vite)
├── server/          # Backend (Express + TypeScript)
│   ├── routes/      # API маршруты (модульная архитектура)
│   ├── services/    # Бизнес-логика
│   ├── middleware/  # Middleware (auth, validation, error)
│   └── utils/       # Утилиты
├── tests/           # Тестовые скрипты
├── docs/            # Документация
└── shared/          # Общие типы и схемы
```

## 🧪 Тестирование

```bash
# Комплексный тест сервисов
node tests/test-services.js

# Тест аутентификации
node tests/test-login.js

# Проверка БД
node tests/test-db-connection.js
```

Подробнее: [tests/README.md](./tests/README.md)

## 📚 Документация

- [Развертывание](./docs/DEPLOYMENT.md)
- [Настройка локального сервера](./docs/LOCAL_SERVER_SETUP.md)
- [Обновление системы](./docs/UPDATE_INSTRUCTIONS.md)
- [Работа с Git](./docs/GIT_SETUP.md)
- [База данных](./docs/DATABASE_IMPORT_GUIDE.md)
- [Полный список документации](./docs/README.md)

## 🏗️ Архитектура

### Backend
- **Framework**: Express.js + TypeScript
- **Database**: PostgreSQL
- **Auth**: Custom JWT-based
- **Architecture**: Модульная (routes → services → storage)

### Frontend
- **Framework**: React 18 + TypeScript
- **Build**: Vite
- **Styling**: Tailwind CSS
- **State**: React Query

### Сервисы
- `AuthService` - Аутентификация и регистрация
- `UserService` - Управление пользователями
- `OrderService` - Управление заказами
- `ReportService` - Генерация отчетов
- `PasswordService` - Хеширование паролей

## 🔧 Основные команды

```bash
# Разработка
npm run dev              # Запуск dev сервера

# База данных
npm run db:push          # Применить схему к БД
npm run db:studio        # Открыть Drizzle Studio

# Тестирование
node tests/test-services.js  # Тесты сервисов
```

## 📝 Лицензия

Proprietary
