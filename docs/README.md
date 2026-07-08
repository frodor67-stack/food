# Документация проекта Food Order System

## 📋 Оглавление

### Развертывание и настройка
- [DEPLOYMENT.md](./DEPLOYMENT.md) - Полное руководство по развертыванию приложения
- [DEPLOYMENT_DB_UPDATE.md](./DEPLOYMENT_DB_UPDATE.md) - Обновление базы данных при развертывании
- [LOCAL_SERVER_SETUP.md](./LOCAL_SERVER_SETUP.md) - Настройка локального сервера для разработки

### Git и контроль версий
- [GIT_SETUP.md](./GIT_SETUP.md) - Подробная настройка Git
- [QUICK_GIT_SETUP.md](./QUICK_GIT_SETUP.md) - Быстрая настройка Git
- [README_GIT.md](./README_GIT.md) - Краткое руководство по Git

### База данных
- [DATABASE_IMPORT_GUIDE.md](./DATABASE_IMPORT_GUIDE.md) - Импорт данных в базу
- [README_DATABASE_BACKUP.md](./README_DATABASE_BACKUP.md) - Резервное копирование БД

### Обновление системы
- [UPDATE_INSTRUCTIONS.md](./UPDATE_INSTRUCTIONS.md) - Инструкции по обновлению
- [README_ОБНОВЛЕНИЕ.md](./README_ОБНОВЛЕНИЕ.md) - Руководство по обновлению (RU)
- [ИНСТРУКЦИЯ_ПО_ОБНОВЛЕНИЮ.md](./ИНСТРУКЦИЯ_ПО_ОБНОВЛЕНИЮ.md) - Подробная инструкция (RU)
- [ОБНОВЛЕНИЕ_ЛОКАЛЬНОЙ_КОПИИ.md](./ОБНОВЛЕНИЕ_ЛОКАЛЬНОЙ_КОПИИ.md) - Обновление локальной копии (RU)
- [КРАТКИЙ_ЧЕКЛИСТ.md](./КРАТКИЙ_ЧЕКЛИСТ.md) - Краткий чеклист обновления (RU)

### FTP и синхронизация
- [FTP_ДИАГНОСТИКА_И_РЕШЕНИЕ.md](./FTP_ДИАГНОСТИКА_И_РЕШЕНИЕ.md) - Диагностика проблем FTP (RU)

### Инструкции для поставщиков
- [SUPPLIER_INSTRUCTIONS.md](./SUPPLIER_INSTRUCTIONS.md) - Инструкции для поставщиков
- [SUPPLIER_MANUAL_README.md](./SUPPLIER_MANUAL_README.md) - Руководство для поставщиков

### Платформа Replit
- [replit.md](./replit.md) - Документация для Replit

## 🏗️ Архитектура проекта

```
foodorder/
├── client/          # Frontend (React + TypeScript)
├── server/          # Backend (Express + TypeScript)
│   ├── routes/      # Модульные маршруты (11 файлов)
│   ├── services/    # Бизнес-логика (5 сервисов)
│   ├── middleware/  # Middleware (auth, validation, error)
│   └── utils/       # Утилиты
├── tests/           # Тестовые скрипты
└── docs/            # Документация (этот каталог)
```

## 🚀 Быстрый старт

1. **Локальная разработка**: [LOCAL_SERVER_SETUP.md](./LOCAL_SERVER_SETUP.md)
2. **Развертывание**: [DEPLOYMENT.md](./DEPLOYMENT.md)
3. **Обновление**: [КРАТКИЙ_ЧЕКЛИСТ.md](./КРАТКИЙ_ЧЕКЛИСТ.md)

## 🔧 Техническая информация

- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React + TypeScript + Vite
- **Database**: PostgreSQL
- **Authentication**: Custom JWT-based
- **FTP Sync**: Автоматическая синхронизация данных
