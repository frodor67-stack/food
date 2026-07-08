# 🖥️ Настройка для локального сервера (вне Replit)

## ⚠️ Важные изменения для локального развертывания

Этот проект был разработан на платформе Replit и содержит 2 специфичных для Replit плагина. Для работы на обычном локальном сервере необходимо выполнить следующие адаптации:

---

## 📦 Replit-специфичные модули

Следующие модули используются только в Replit-окружении и **опциональны** для локального сервера:

```json
"@replit/vite-plugin-cartographer": "^0.2.7"           // Опционально
"@replit/vite-plugin-runtime-error-modal": "^0.0.3"   // Опционально
```

### Функциональность этих плагинов:

1. **`@replit/vite-plugin-cartographer`** 
   - Интеграция с Replit Workspace
   - Навигация между файлами в IDE
   - **НЕ критична** для работы приложения

2. **`@replit/vite-plugin-runtime-error-modal`**
   - Отображение модального окна с ошибками во время разработки
   - **НЕ критична** для работы приложения
   - Можно заменить стандартными инструментами браузера (DevTools)

---

## 🔧 Адаптация vite.config.ts

### Вариант 1: Удаление Replit плагинов (рекомендуется)

Создайте новый файл `vite.config.local.ts`:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path, { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client", "src"),
      "@assets": path.resolve(__dirname, "attached_assets"),
    },
  },
  root: path.resolve(__dirname, "client"),
  build: {
    outDir: path.resolve(__dirname, "dist/client"),
    emptyOutDir: true,
  },
});
```

Затем обновите скрипты в `package.json`:

```json
{
  "scripts": {
    "dev": "NODE_ENV=development tsx server/index.ts",
    "build": "vite build -c vite.config.local.ts && esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist",
    "start": "NODE_ENV=production node dist/index.js",
    "check": "tsc",
    "db:push": "drizzle-kit push"
  }
}
```

### Вариант 2: Условное подключение плагинов

Если вы хотите сохранить совместимость с Replit, измените `vite.config.ts`:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path, { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Проверяем, запущено ли приложение в Replit
const isReplit = process.env.REPL_ID !== undefined;

// Условная загрузка Replit плагинов
let replitPlugins = [];
if (isReplit) {
  try {
    const cartographer = await import("@replit/vite-plugin-cartographer");
    const errorModal = await import("@replit/vite-plugin-runtime-error-modal");
    replitPlugins = [
      cartographer.default(),
      errorModal.default(),
    ];
  } catch (error) {
    console.warn("Replit plugins not available, skipping...");
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    ...replitPlugins,
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client", "src"),
      "@assets": path.resolve(__dirname, "attached_assets"),
    },
  },
  root: path.resolve(__dirname, "client"),
  build: {
    outDir: path.resolve(__dirname, "dist/client"),
    emptyOutDir: true,
  },
});
```

### Вариант 3: Удаление зависимостей

Если вы не планируете возвращаться в Replit, удалите эти пакеты:

```bash
npm uninstall @replit/vite-plugin-cartographer @replit/vite-plugin-runtime-error-modal
```

Затем удалите импорты из `vite.config.ts`.

---

## 🌍 Проверка совместимости всех модулей

Все остальные **97 модулей** полностью совместимы с локальным сервером:

### ✅ Модули, работающие на любом сервере:

#### Database & ORM (5 модулей)
- ✅ `@neondatabase/serverless` - Работает с любым PostgreSQL
- ✅ `drizzle-orm` - Универсальный ORM
- ✅ `drizzle-kit` - CLI инструменты
- ✅ `drizzle-zod` - Валидация
- ✅ `connect-pg-simple` - Session store

#### Backend Framework (4 модуля)
- ✅ `express` - Стандартный веб-сервер
- ✅ `express-session` - Session middleware
- ✅ `passport` - Аутентификация
- ✅ `passport-local` - Local strategy

#### Frontend Framework (все модули)
- ✅ `react` - UI библиотека
- ✅ `react-dom` - DOM рендерер
- ✅ `vite` - Build tool
- ✅ `typescript` - Компилятор
- ✅ Все 23 Radix UI компонента
- ✅ `tailwindcss` и все CSS плагины
- ✅ `wouter` - Роутинг
- ✅ `@tanstack/react-query` - State management

#### Utility Libraries (все модули)
- ✅ `zod` - Валидация
- ✅ `date-fns` - Date утилиты
- ✅ `xlsx` - Excel экспорт
- ✅ `jspdf` - PDF генерация
- ✅ `qrcode` - QR код генератор
- ✅ `html5-qrcode` - QR сканер
- ✅ `ws` - WebSocket
- ✅ Все остальные утилиты

---

## 🚀 Пошаговая инструкция для локального сервера

### 1. Клонирование проекта
```bash
git clone <repository-url>
cd foodorder
```

### 2. Удаление Replit-зависимостей (опционально)
```bash
npm uninstall @replit/vite-plugin-cartographer @replit/vite-plugin-runtime-error-modal
```

### 3. Обновление vite.config.ts
Используйте один из вариантов, описанных выше.

### 4. Установка зависимостей
```bash
npm install
```

### 5. Настройка переменных окружения
Создайте `.env` файл:
```env
DATABASE_URL=postgresql://foodorder_user:password@localhost:5432/foodorder
PGHOST=localhost
PGPORT=5432
PGUSER=foodorder_user
PGPASSWORD=your_password
PGDATABASE=foodorder
NODE_ENV=development
SESSION_SECRET=your_random_secret_key_here
```

### 6. Инициализация базы данных
```bash
# Создайте базу данных
createdb foodorder

# Или через psql:
psql -U postgres -c "CREATE DATABASE foodorder;"

# Примените миграции
npm run db:push
```

### 7. Запуск приложения
```bash
# Development режим
npm run dev

# Production сборка и запуск
npm run build
npm start
```

---

## 🔍 Проверка корректности установки

### Тест 1: Проверка модулей
```bash
# Все модули должны успешно установиться
npm install

# Проверка на уязвимости
npm audit

# Исправление уязвимостей (если есть)
npm audit fix
```

### Тест 2: Проверка сборки
```bash
# TypeScript проверка
npm run check

# Сборка frontend
vite build

# Сборка backend
esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist
```

### Тест 3: Запуск приложения
```bash
# Запуск dev сервера
npm run dev

# Проверьте в браузере:
# http://localhost:5000

# Должна открыться страница входа
```

### Тест 4: Проверка базы данных
```bash
# Подключение к БД
psql -h localhost -U foodorder_user -d foodorder

# Проверка таблиц
\dt

# Должны быть созданы таблицы:
# - users
# - organizations
# - pickup_locations
# - orders
# - session
```

---

## 🐛 Типичные проблемы и решения

### Проблема 1: Ошибка импорта Replit плагинов

**Ошибка:**
```
Error: Cannot find module '@replit/vite-plugin-cartographer'
```

**Решение:**
```bash
# Вариант A: Удалить плагины из vite.config.ts
# Вариант B: Установить плагины (если нужна совместимость с Replit)
npm install @replit/vite-plugin-cartographer @replit/vite-plugin-runtime-error-modal --save-dev
```

### Проблема 2: Порт 5000 занят

**Решение:**
```bash
# Найти процесс
lsof -i :5000

# Или изменить порт в server/index.ts
# const PORT = process.env.PORT || 3000;
```

### Проблема 3: DATABASE_URL не найден

**Решение:**
```bash
# Проверьте .env файл
cat .env

# Убедитесь, что переменная установлена
echo $DATABASE_URL

# Или установите вручную
export DATABASE_URL="postgresql://foodorder_user:password@localhost:5432/foodorder"
```

### Проблема 4: ESBUILD ошибки сборки

**Решение:**
```bash
# Очистка и пересборка
rm -rf dist node_modules
npm install
npm run build
```

---

## 📊 Сравнение: Replit vs Локальный сервер

| Характеристика | Replit | Локальный сервер |
|----------------|--------|------------------|
| Replit плагины | ✅ Да | ⚠️ Опционально |
| PostgreSQL | ✅ Встроенная | 🔧 Установка вручную |
| Node.js | ✅ Предустановлен | 🔧 Установка вручную |
| Все остальные модули | ✅ Работает | ✅ Работает |
| Performance | ~Normal | ⚡ Выше |
| Контроль | 🌐 Облако | 🖥️ Полный |
| Стоимость | 💰 Платная подписка | 🆓 Бесплатно |

---

## 🎓 Рекомендации для production

### 1. Использование чистого vite.config
Для production используйте конфигурацию без Replit плагинов:

```typescript
// vite.config.production.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path, { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client", "src"),
      "@assets": path.resolve(__dirname, "attached_assets"),
    },
  },
  root: path.resolve(__dirname, "client"),
  build: {
    outDir: path.resolve(__dirname, "dist/client"),
    emptyOutDir: true,
    minify: "esbuild",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          ui: [
            "@radix-ui/react-dialog",
            "@radix-ui/react-dropdown-menu",
            "@radix-ui/react-select",
          ],
        },
      },
    },
  },
});
```

Команда сборки:
```bash
vite build -c vite.config.production.ts
```

### 2. Environment Variables
Создайте отдельные `.env` файлы:

```bash
.env.development    # Для разработки
.env.production     # Для production
.env.local          # Локальные переопределения (не коммитить!)
```

### 3. Docker контейнеризация (опционально)

```dockerfile
# Dockerfile
FROM node:20-alpine

WORKDIR /app

# Копирование зависимостей
COPY package*.json ./
RUN npm ci --only=production

# Копирование кода
COPY . .

# Сборка
RUN npm run build

# Запуск
EXPOSE 5000
CMD ["npm", "start"]
```

---

## ✅ Контрольный список миграции

- [ ] Удалены или условно подключены Replit плагины
- [ ] Обновлен `vite.config.ts`
- [ ] Создан `.env` файл с локальными настройками
- [ ] PostgreSQL установлен и настроен
- [ ] База данных создана
- [ ] Все зависимости установлены (`npm install`)
- [ ] Миграции применены (`npm run db:push`)
- [ ] Приложение собирается (`npm run build`)
- [ ] Приложение запускается (`npm start`)
- [ ] Все функции работают корректно
- [ ] (Опционально) PM2 настроен для production
- [ ] (Опционально) Nginx настроен как reverse proxy

---

## 📝 Заключение

**Все 97 из 99 модулей (98%)** полностью совместимы с локальным сервером без каких-либо изменений.

Только 2 Replit-специфичных плагина требуют внимания, но они:
- ✅ Не критичны для функциональности
- ✅ Легко удаляются или отключаются
- ✅ Не влияют на работу приложения

Приложение **полностью готово** к развертыванию на любом локальном сервере после минимальных адаптаций конфигурации Vite.

---

**Версия документа:** 1.0  
**Дата создания:** 27 октября 2025  
**Совместимость:** Все операционные системы с Node.js 20+
