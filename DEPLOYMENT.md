# Инструкция по развертыванию FoodOrder на локальном сервере

## Требования к системе

### Необходимое программное обеспечение:
1. **Node.js** версии 18.x или 20.x
   - Скачать: https://nodejs.org/
   - Проверить версию: `node --version`

2. **PostgreSQL** версии 14+ 
   - Скачать: https://www.postgresql.org/download/
   - Проверить версию: `psql --version`

3. **Git** (опционально, для клонирования репозитория)
   - Скачать: https://git-scm.com/downloads

## Шаг 1: Получение кода проекта

### Вариант A: Скачать архив
1. Скачайте архив проекта
2. Распакуйте в желаемую директорию

### Вариант B: Клонировать репозиторий (если доступен)
```bash
git clone <URL_РЕПОЗИТОРИЯ>
cd foodorder
```

## Шаг 2: Настройка базы данных PostgreSQL

### 2.1 Создание базы данных

#### Windows:
1. Откройте командную строку (cmd)
2. Подключитесь к PostgreSQL:
```cmd
psql -U postgres
```

3. Создайте базу данных:
```sql
CREATE DATABASE foodorder;
\q
```

#### Linux/macOS:
```bash
# Подключиться к PostgreSQL
sudo -u postgres psql

# Создать базу данных
CREATE DATABASE foodorder;
\q
```

### 2.2 Создание пользователя (опционально)
```sql
-- В psql выполните:
CREATE USER foodorder_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE foodorder TO foodorder_user;
```

## Шаг 3: Настройка переменных окружения

1. Создайте файл `.env` в корневой директории проекта:

```bash
# Windows
copy .env.example .env

# Linux/macOS
cp .env.example .env
```

2. Отредактируйте файл `.env` и укажите параметры подключения к базе данных:

```env
# Пример для локального сервера с пользователем postgres
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/foodorder

# Или более детально:
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=your_password
PGDATABASE=foodorder

# Порт для приложения (по умолчанию 5000)
PORT=5000

# Режим разработки
NODE_ENV=development
```

**Важно:** Замените `your_password` на реальный пароль от PostgreSQL

## Шаг 4: Установка зависимостей

Откройте терминал в директории проекта и выполните:

```bash
npm install
```

Этот процесс может занять несколько минут.

## Шаг 5: Инициализация базы данных

### 5.1 Применение миграций

```bash
# Создать таблицы в базе данных
npm run db:push
```

### 5.2 Создание первого администратора (опционально)

Вы можете создать администратора через интерфейс приложения или напрямую через SQL:

```sql
-- Подключитесь к базе данных
psql -U postgres -d foodorder

-- Создайте администратора
INSERT INTO users (employee_id, full_name, password, role, organization_id)
VALUES ('admin', 'Администратор', 'admin123', 'admin', NULL);
```

## Шаг 6: Запуск приложения

### Режим разработки (с hot-reload):
```bash
npm run dev
```

### Производственный режим:
```bash
# Сборка проекта
npm run build

# Запуск
npm start
```

## Шаг 7: Доступ к приложению

После успешного запуска приложение будет доступно по адресу:
```
http://localhost:5000
```

### Учетные данные для входа:
- **Табельный номер:** admin
- **Пароль:** admin123

**Важно:** Смените пароль администратора после первого входа!

## Устранение неполадок

### Проблема: Ошибка подключения к базе данных

**Решение:**
1. Убедитесь, что PostgreSQL запущен:
   - Windows: Проверьте службы Windows (services.msc)
   - Linux: `sudo systemctl status postgresql`
   - macOS: `brew services list`

2. Проверьте параметры подключения в `.env`
3. Убедитесь, что база данных создана:
   ```bash
   psql -U postgres -l | grep foodorder
   ```

### Проблема: Порт 5000 занят

**Решение:**
Измените порт в файле `.env`:
```env
PORT=3000
```

### Проблема: Ошибки при установке зависимостей

**Решение:**
1. Очистите кеш npm:
   ```bash
   npm cache clean --force
   ```

2. Удалите node_modules и установите заново:
   ```bash
   # Windows
   rmdir /s /q node_modules
   del package-lock.json
   npm install

   # Linux/macOS
   rm -rf node_modules package-lock.json
   npm install
   ```

### Проблема: Миграции не применяются

**Решение:**
1. Проверьте подключение к базе данных
2. Убедитесь, что база данных пуста или удалите старые таблицы:
   ```sql
   DROP SCHEMA public CASCADE;
   CREATE SCHEMA public;
   ```
3. Запустите миграции снова:
   ```bash
   npm run db:push
   ```

## Структура проекта

```
foodorder/
├── client/              # Frontend (React + Vite)
│   ├── src/
│   │   ├── pages/      # Страницы приложения
│   │   ├── components/ # Компоненты UI
│   │   └── lib/        # Утилиты
├── server/             # Backend (Express)
│   ├── routes.ts       # API маршруты
│   ├── storage.ts      # Работа с БД
│   └── index.ts        # Точка входа
├── shared/             # Общий код
│   └── schema.ts       # Схемы БД и типы
├── .env                # Переменные окружения
└── package.json        # Зависимости
```

## Резервное копирование

### Создание резервной копии базы данных:
```bash
# Windows
pg_dump -U postgres -d foodorder > backup.sql

# Linux/macOS
pg_dump -U postgres foodorder > backup.sql
```

### Восстановление из резервной копии:
```bash
# Windows
psql -U postgres -d foodorder < backup.sql

# Linux/macOS
psql -U postgres foodorder < backup.sql
```

## Производственное развертывание

Для развертывания в производственной среде:

1. Измените `NODE_ENV` на `production` в `.env`
2. Настройте HTTPS (например, через Nginx)
3. Используйте менеджер процессов (PM2):
   ```bash
   npm install -g pm2
   pm2 start npm --name "foodorder" -- start
   pm2 save
   pm2 startup
   ```

4. Настройте автоматическое резервное копирование базы данных
5. Настройте мониторинг и логирование

## Дополнительные команды

```bash
# Просмотр логов разработки
npm run dev

# Проверка TypeScript
npm run type-check

# Генерация типов из схемы БД
npm run db:generate

# Открыть студию Drizzle (GUI для БД)
npm run db:studio
```

## Поддержка

Если у вас возникли проблемы:
1. Проверьте логи приложения в консоли
2. Проверьте логи PostgreSQL
3. Убедитесь, что все зависимости установлены корректно
4. Проверьте версии Node.js и PostgreSQL

## Лицензия и контакты

Проект разработан для управления корпоративным питанием.
