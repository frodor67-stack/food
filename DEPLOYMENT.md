# 📦 Инструкция по развертыванию FoodOrder System

## 🎯 Обзор системы

**FoodOrder** — это полнофункциональное веб-приложение для управления корпоративными заказами еды с многоуровневой аутентификацией и системой выдачи на основе QR-кодов.

### Основные возможности:
- 👥 Многоуровневая аутентификация (сотрудники, операторы, администраторы, суперадминистраторы, поставщики)
- 📦 Управление заказами с отслеживанием статусов
- 🏢 Управление организациями и точками выдачи
- 📱 QR-код система для выдачи заказов
- 🌍 Мультиязычность (Русский, Английский, Турецкий)
- 📊 Отчеты и статистика

---

## 📋 Системные требования

### Обязательные компоненты:

1. **Node.js** 
   - Версия: **20.x или выше** (рекомендуется 20.19.3)
   - Проверка: `node --version`

2. **npm**
   - Версия: **10.x или выше** (рекомендуется 10.8.2)
   - Проверка: `npm --version`

3. **PostgreSQL**
   - Версия: **14.x или выше** (рекомендуется 16.x)
   - Проверка: `psql --version`

### Операционная система:
- ✅ Linux (Ubuntu 20.04+, Debian 11+, CentOS 8+)
- ✅ macOS 11+
- ✅ Windows 10/11 (с WSL2 рекомендуется)

---

## 🗂️ Архитектура проекта

### Технологический стек:

#### Backend:
- **Express.js** 4.21.2 — веб-сервер
- **PostgreSQL** — реляционная база данных
- **Drizzle ORM** 0.39.1 — ORM для работы с БД
- **express-session** + **connect-pg-simple** — управление сессиями
- **Passport.js** — аутентификация
- **ws** — WebSocket для real-time обновлений
- **tsx** — TypeScript execution для разработки
- **esbuild** — сборка для production

#### Frontend:
- **React** 18.3.1 — UI библиотека
- **TypeScript** 5.6.3 — типизация
- **Vite** 5.4.14 — сборщик и dev-сервер
- **Tailwind CSS** 3.4.17 — CSS фреймворк
- **shadcn/ui** (Radix UI) — UI компоненты
- **TanStack React Query** 5.60.5 — управление серверным состоянием
- **Wouter** 3.3.5 — клиентская маршрутизация
- **React Hook Form** 7.55.0 — управление формами
- **Zod** 3.24.2 — валидация данных
- **date-fns** 3.6.0 — работа с датами
- **html5-qrcode** 2.3.8 — сканирование QR-кодов
- **qrcode** 1.5.4 — генерация QR-кодов
- **jspdf** + **jspdf-autotable** — генерация PDF отчетов
- **xlsx** 0.18.5 — экспорт в Excel
- **Lucide React** — иконки
- **Framer Motion** — анимации

---

## 📦 Полный список модулей

### Production Dependencies (85 пакетов)

#### Core Framework & Runtime
```
express@4.21.2              - HTTP сервер
react@18.3.1                - UI библиотека
react-dom@18.3.1            - React DOM рендерер
typescript@5.6.3            - TypeScript компилятор
tsx@4.19.1                  - TypeScript executor для dev
vite@5.4.14                 - Сборщик и dev сервер
esbuild@0.25.0              - JavaScript bundler
wouter@3.3.5                - Клиентская маршрутизация
```

#### Database & ORM
```
@neondatabase/serverless@0.10.4  - PostgreSQL драйвер
drizzle-orm@0.39.1               - ORM для TypeScript
drizzle-kit@0.30.4               - Drizzle CLI инструменты
drizzle-zod@0.7.0                - Интеграция Drizzle + Zod
connect-pg-simple@10.0.0         - PostgreSQL session store
```

#### Authentication & Session
```
express-session@1.18.1      - Session middleware
passport@0.7.0              - Аутентификация
passport-local@1.0.0        - Local strategy
openid-client@6.5.1         - OpenID Connect
```

#### UI Components (Radix UI - 23 пакета)
```
@radix-ui/react-accordion@1.2.4
@radix-ui/react-alert-dialog@1.1.7
@radix-ui/react-aspect-ratio@1.1.3
@radix-ui/react-avatar@1.1.4
@radix-ui/react-checkbox@1.1.5
@radix-ui/react-collapsible@1.1.4
@radix-ui/react-context-menu@2.2.7
@radix-ui/react-dialog@1.1.7
@radix-ui/react-dropdown-menu@2.1.7
@radix-ui/react-hover-card@1.1.7
@radix-ui/react-label@2.1.3
@radix-ui/react-menubar@1.1.7
@radix-ui/react-navigation-menu@1.2.6
@radix-ui/react-popover@1.1.7
@radix-ui/react-progress@1.1.3
@radix-ui/react-radio-group@1.2.4
@radix-ui/react-scroll-area@1.2.4
@radix-ui/react-select@2.1.7
@radix-ui/react-separator@1.1.3
@radix-ui/react-slider@1.2.4
@radix-ui/react-slot@1.2.0
@radix-ui/react-switch@1.1.4
@radix-ui/react-tabs@1.1.4
@radix-ui/react-toast@1.2.7
@radix-ui/react-toggle@1.1.3
@radix-ui/react-toggle-group@1.1.3
@radix-ui/react-tooltip@1.2.0
```

#### Styling & CSS
```
tailwindcss@3.4.17              - CSS фреймворк
@tailwindcss/vite@4.1.3         - Tailwind Vite plugin
@tailwindcss/typography@0.5.15  - Typography plugin
tailwind-merge@2.6.0            - Утилита для merge классов
tailwindcss-animate@1.0.7       - Анимации
tw-animate-css@1.2.5            - Дополнительные анимации
class-variance-authority@0.7.1  - Варианты компонентов
autoprefixer@10.4.20            - CSS autoprefixer
postcss@8.4.47                  - CSS процессор
```

#### Forms & Validation
```
react-hook-form@7.55.0          - Управление формами
@hookform/resolvers@3.10.0      - Resolvers для форм
zod@3.24.2                      - Schema валидация
zod-validation-error@3.4.0      - Форматирование ошибок
input-otp@1.4.2                 - OTP input компонент
```

#### State Management & Data Fetching
```
@tanstack/react-query@5.60.5    - Server state management
memoizee@0.4.17                 - Мemoization утилита
memorystore@1.6.7               - Memory session store
```

#### QR Code & PDF Generation
```
html5-qrcode@2.3.8              - QR код сканер
qrcode@1.5.4                    - QR код генератор
jspdf@3.0.3                     - PDF генерация
jspdf-autotable@5.0.2           - Таблицы в PDF
```

#### Data Processing & Export
```
xlsx@0.18.5                     - Excel экспорт/импорт
```

#### Icons & UI Utilities
```
lucide-react@0.453.0            - Библиотека иконок
react-icons@5.4.0               - Дополнительные иконки
cmdk@1.1.1                      - Command palette
vaul@1.1.2                      - Drawer компонент
embla-carousel-react@8.6.0      - Carousel компонент
react-resizable-panels@2.1.7    - Resizable panels
```

#### Date & Time
```
date-fns@3.6.0                  - Date утилиты
react-day-picker@8.10.1         - Date picker компонент
```

#### Charts & Visualization
```
recharts@2.15.2                 - Библиотека графиков
framer-motion@11.13.1           - Анимации
```

#### WebSocket & Real-time
```
ws@8.18.0                       - WebSocket библиотека
```

#### Theming
```
next-themes@0.4.6               - Управление темами
```

#### Utilities
```
clsx@2.1.1                      - Утилита для classnames
@jridgewell/trace-mapping@0.3.25 - Source map tracing
```

### Development Dependencies (13 пакетов)

#### TypeScript Type Definitions
```
@types/connect-pg-simple@7.0.3
@types/express@4.17.21
@types/express-session@1.18.0
@types/memoizee@0.4.12
@types/node@20.16.11
@types/passport@1.0.16
@types/passport-local@1.0.38
@types/qrcode@1.5.5
@types/react@18.3.11
@types/react-dom@18.3.1
@types/ws@8.5.13
```

#### Vite Plugins & Build Tools
```
@vitejs/plugin-react@4.3.2                      - React plugin для Vite
@replit/vite-plugin-cartographer@0.2.7          - Replit интеграция
@replit/vite-plugin-runtime-error-modal@0.0.3   - Error modal
```

### Optional Dependencies (1 пакет)
```
bufferutil@4.0.8                - WebSocket оптимизация
```

**Итого: 99 пакетов** (85 production + 13 dev + 1 optional)

---

## 🔧 Установка на локальный сервер

### Шаг 1: Установка Node.js

#### Ubuntu/Debian:
```bash
# Установка через NodeSource
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Проверка установки
node --version
npm --version
```

#### CentOS/RHEL:
```bash
# Установка через NodeSource
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo yum install -y nodejs

# Проверка установки
node --version
npm --version
```

#### macOS:
```bash
# Установка через Homebrew
brew install node@20

# Проверка установки
node --version
npm --version
```

#### Windows:
1. Скачайте установщик с [nodejs.org](https://nodejs.org/)
2. Запустите установщик (рекомендуется LTS версия 20.x)
3. Проверьте установку в PowerShell:
```powershell
node --version
npm --version
```

---

### Шаг 2: Установка PostgreSQL

#### Ubuntu/Debian:
```bash
# Установка PostgreSQL
sudo apt update
sudo apt install -y postgresql postgresql-contrib

# Запуск сервиса
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Проверка статуса
sudo systemctl status postgresql
```

#### CentOS/RHEL:
```bash
# Установка PostgreSQL
sudo yum install -y postgresql-server postgresql-contrib

# Инициализация БД
sudo postgresql-setup initdb

# Запуск сервиса
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

#### macOS:
```bash
# Установка через Homebrew
brew install postgresql@16

# Запуск сервиса
brew services start postgresql@16
```

#### Windows:
1. Скачайте установщик с [postgresql.org](https://www.postgresql.org/download/windows/)
2. Запустите установщик
3. Запомните пароль для пользователя `postgres`

---

### Шаг 3: Настройка базы данных

```bash
# Подключение к PostgreSQL
sudo -u postgres psql

# В psql консоли выполните:
CREATE DATABASE foodorder;
CREATE USER foodorder_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE foodorder TO foodorder_user;

# Для PostgreSQL 15+:
\c foodorder
GRANT ALL ON SCHEMA public TO foodorder_user;

# Выход из psql
\q
```

---

### Шаг 4: Клонирование и настройка проекта

```bash
# 1. Клонируйте репозиторий (или распакуйте архив)
git clone <repository-url> foodorder
cd foodorder

# 2. Создайте файл переменных окружения
cat > .env << EOF
# Database Configuration
DATABASE_URL=postgresql://foodorder_user:your_secure_password@localhost:5432/foodorder
PGHOST=localhost
PGPORT=5432
PGUSER=foodorder_user
PGPASSWORD=your_secure_password
PGDATABASE=foodorder

# Node Environment
NODE_ENV=development

# Session Configuration (сгенерируйте случайную строку)
SESSION_SECRET=$(openssl rand -base64 32)
EOF

# Для Windows PowerShell:
# $env:SESSION_SECRET = -join ((65..90) + (97..122) | Get-Random -Count 32 | % {[char]$_})
# @"
# DATABASE_URL=postgresql://foodorder_user:your_password@localhost:5432/foodorder
# PGHOST=localhost
# PGPORT=5432
# PGUSER=foodorder_user
# PGPASSWORD=your_password
# PGDATABASE=foodorder
# NODE_ENV=development
# SESSION_SECRET=$env:SESSION_SECRET
# "@ | Out-File -FilePath .env -Encoding utf8

# 3. Установите зависимости
npm install
```

---

### Шаг 5: Инициализация базы данных

```bash
# Применение миграций к базе данных
npm run db:push

# Эта команда создаст все необходимые таблицы:
# - users (пользователи)
# - organizations (организации)
# - pickup_locations (точки выдачи)
# - orders (заказы)
# - session (сессии)
```

---

### Шаг 6: Запуск приложения

#### Режим разработки (Development):
```bash
npm run dev

# Приложение будет доступно по адресу:
# http://localhost:5000
```

#### Режим production:

```bash
# 1. Сборка проекта
npm run build

# Эта команда создаст:
# - dist/client/ — оптимизированные frontend файлы
# - dist/index.js — собранный backend код

# 2. Установите переменную окружения для production
export NODE_ENV=production

# Или в .env файле измените:
# NODE_ENV=production

# 3. Запуск приложения
npm start

# Приложение будет доступно по адресу:
# http://localhost:5000
```

---

## 🌐 Настройка для production

### 1. Использование Process Manager (PM2)

```bash
# Установка PM2 глобально
npm install -g pm2

# Создание файла конфигурации PM2
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'foodorder',
    script: './dist/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm Z',
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
}
EOF

# Создание директории для логов
mkdir -p logs

# Запуск приложения
pm2 start ecosystem.config.js

# Просмотр статуса
pm2 status

# Просмотр логов
pm2 logs foodorder

# Автозапуск при перезагрузке сервера
pm2 startup
pm2 save
```

---

### 2. Настройка Nginx как Reverse Proxy

```bash
# Установка Nginx
sudo apt install nginx  # Ubuntu/Debian
# или
sudo yum install nginx  # CentOS/RHEL

# Создание конфигурации
sudo nano /etc/nginx/sites-available/foodorder
```

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Лимиты для загрузки файлов
    client_max_body_size 50M;

    # Проксирование к Node.js приложению
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Таймауты
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # WebSocket поддержка
    location /ws {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }

    # Статические файлы с кешированием
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://localhost:5000;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

```bash
# Активация конфигурации
sudo ln -s /etc/nginx/sites-available/foodorder /etc/nginx/sites-enabled/

# Проверка конфигурации
sudo nginx -t

# Перезапуск Nginx
sudo systemctl restart nginx
```

---

## 🎓 Первый запуск и инициализация данных

После успешной установки и запуска приложения:

### Создание первого SuperAdmin пользователя

Подключитесь к БД и выполните:

```sql
-- Подключение к БД
psql -h localhost -U foodorder_user -d foodorder

-- Создание SuperAdmin (замените значения на свои)
INSERT INTO users (username, full_name, password, email, role, organization_id, pickup_location_id, needs_password_setup)
VALUES (
    'admin',                    -- username для входа
    'Системный Администратор',  -- полное имя
    '123456',                   -- временный пароль (потребует смены при первом входе)
    'admin@example.com',        -- email
    'superadmin',               -- роль
    NULL,                       -- SuperAdmin не привязан к организации
    NULL,                       -- SuperAdmin не привязан к точке выдачи
    true                        -- потребует смены пароля
);
```

### Вход в систему

1. Откройте браузер: `http://localhost:5000`
2. Нажмите "Вход для администратора"
3. Введите учетные данные:
   - Username: `admin`
   - Password: `123456`
4. Установите новый пароль
5. Начните настройку системы

---

## 🔐 Безопасность

### 1. Создание надежного SESSION_SECRET

```bash
# Генерация случайного секрета
openssl rand -base64 64

# Добавьте результат в .env:
# SESSION_SECRET=<сгенерированная_строка>
```

### 2. Настройка PostgreSQL для безопасности

Отредактируйте `/etc/postgresql/16/main/pg_hba.conf`:

```
# Локальные соединения
local   all             all                                     peer
host    all             all             127.0.0.1/32            scram-sha-256
host    all             all             ::1/128                 scram-sha-256
```

---

## 🆘 Решение проблем

### Проблема: Не удается подключиться к БД

**Решение:**
```bash
# Проверьте статус PostgreSQL
sudo systemctl status postgresql

# Проверьте подключение
psql -h localhost -U foodorder_user -d foodorder

# Проверьте логи PostgreSQL
sudo tail -f /var/log/postgresql/postgresql-16-main.log

# Проверьте переменные окружения
cat .env | grep DATABASE_URL
```

### Проблема: Порт 5000 уже занят

**Решение:**
```bash
# Найдите процесс, использующий порт
sudo lsof -i :5000

# Остановите процесс
sudo kill -9 <PID>
```

### Проблема: Ошибки при установке модулей

**Решение:**
```bash
# Очистка кеша npm
npm cache clean --force

# Удаление node_modules и переустановка
rm -rf node_modules package-lock.json
npm install

# Если не помогло, обновите npm
npm install -g npm@latest
```

---

## 📁 Структура проекта

```
foodorder/
├── client/                    # Frontend код
│   ├── src/
│   │   ├── components/       # React компоненты
│   │   ├── context/          # React Context
│   │   ├── hooks/            # Custom hooks
│   │   ├── lib/              # Утилиты
│   │   ├── pages/            # Страницы
│   │   ├── translations/     # Переводы (ru, en, tr)
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── index.html
├── server/                    # Backend код
│   ├── index.ts              # Express server
│   ├── routes.ts             # API routes
│   ├── storage.ts            # Слой работы с БД
│   └── vite.ts               # Vite интеграция
├── shared/                    # Общий код
│   └── schema.ts             # Drizzle схема БД
├── migrations/                # Миграции БД
├── dist/                      # Production build
├── .env                       # Переменные окружения
├── package.json              # npm зависимости
└── DEPLOYMENT.md             # Этот файл
```

---

## ✅ Контрольный список установки

- [ ] Node.js 20.x установлен
- [ ] PostgreSQL 14+ установлен и запущен
- [ ] База данных `foodorder` создана
- [ ] Пользователь БД `foodorder_user` создан
- [ ] Файл `.env` создан с корректными данными
- [ ] Зависимости установлены (`npm install`)
- [ ] Миграции применены (`npm run db:push`)
- [ ] Приложение запускается (`npm run dev`)
- [ ] SuperAdmin пользователь создан
- [ ] Вход в систему работает

---

## 📞 Поддержка

При возникновении проблем проверьте:
1. Логи приложения (консоль или `pm2 logs`)
2. Логи PostgreSQL
3. Переменные окружения в `.env`
4. Подключение к базе данных

---

**Версия документа:** 2.0  
**Дата обновления:** 27 октября 2025  
**Совместимость:** Node.js 20.x, PostgreSQL 14+
