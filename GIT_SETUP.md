# 🔗 Настройка Git репозитория для клонирования

## 📋 Текущий статус проекта

Проект уже инициализирован как Git репозиторий с коммитами, но **не имеет удаленного репозитория** (remote origin).

Последние коммиты:
```
09c99d5 - Add comprehensive setup and module documentation
b2305e9 - Update deployment instructions and add local setup guide
843464b - Add missing translations for operator and profile sections
7036a02 - Update English and Turkish translation files
ce52654 - Update database schema to support new order management features
```

---

## 🎯 Шаги для создания репозитория

### Вариант 1: GitHub (рекомендуется)

#### Шаг 1: Создайте репозиторий на GitHub

1. Перейдите на [github.com](https://github.com)
2. Войдите в свой аккаунт
3. Нажмите кнопку **"New repository"** или перейдите на https://github.com/new
4. Заполните форму:
   - **Repository name:** `foodorder-system` (или любое другое имя)
   - **Description:** "Corporate food ordering system with QR-based pickup"
   - **Visibility:** 
     - ✅ **Private** (рекомендуется для корпоративных проектов)
     - ⚠️ **Public** (если хотите открытый код)
   - ⚠️ **НЕ устанавливайте флажки:**
     - ❌ "Add a README file"
     - ❌ "Add .gitignore"
     - ❌ "Choose a license"
5. Нажмите **"Create repository"**

#### Шаг 2: Подключите локальный репозиторий к GitHub

После создания репозитория GitHub покажет команды. Используйте следующие:

```bash
# Добавьте remote origin (замените YOUR_USERNAME и REPO_NAME)
git remote add origin https://github.com/YOUR_USERNAME/foodorder-system.git

# Или используйте SSH (если настроен SSH ключ)
git remote add origin git@github.com:YOUR_USERNAME/foodorder-system.git

# Проверьте remote
git remote -v

# Push существующих коммитов
git branch -M main
git push -u origin main
```

#### Шаг 3: Получите ссылку для клонирования

После успешного push'а, ссылка для клонирования будет:

**HTTPS:**
```
https://github.com/YOUR_USERNAME/foodorder-system.git
```

**SSH:**
```
git@github.com:YOUR_USERNAME/foodorder-system.git
```

---

### Вариант 2: GitLab

#### Шаг 1: Создайте проект на GitLab

1. Перейдите на [gitlab.com](https://gitlab.com)
2. Нажмите **"New project"** → **"Create blank project"**
3. Заполните форму:
   - **Project name:** `foodorder-system`
   - **Visibility Level:** Private или Public
   - ❌ Снимите флажок "Initialize repository with a README"
4. Нажмите **"Create project"**

#### Шаг 2: Подключите репозиторий

```bash
# Добавьте remote origin
git remote add origin https://gitlab.com/YOUR_USERNAME/foodorder-system.git

# Или SSH
git remote add origin git@gitlab.com:YOUR_USERNAME/foodorder-system.git

# Push коммитов
git branch -M main
git push -u origin main
```

#### Шаг 3: Ссылка для клонирования

**HTTPS:**
```
https://gitlab.com/YOUR_USERNAME/foodorder-system.git
```

**SSH:**
```
git@gitlab.com:YOUR_USERNAME/foodorder-system.git
```

---

### Вариант 3: Bitbucket

#### Шаг 1: Создайте репозиторий

1. Перейдите на [bitbucket.org](https://bitbucket.org)
2. Нажмите **"Create repository"**
3. Заполните форму:
   - **Repository name:** `foodorder-system`
   - **Access level:** Private
   - ❌ "Include a README?" → No
4. Нажмите **"Create repository"**

#### Шаг 2: Подключите репозиторий

```bash
git remote add origin https://YOUR_USERNAME@bitbucket.org/YOUR_USERNAME/foodorder-system.git
git push -u origin main
```

---

### Вариант 4: Самостоятельный Git сервер (GitLab CE, Gitea, Gogs)

Если у вас есть собственный Git сервер:

```bash
# Замените URL на адрес вашего сервера
git remote add origin https://git.your-domain.com/foodorder-system.git
# или
git remote add origin ssh://git@git.your-domain.com/foodorder-system.git

git push -u origin main
```

---

## 📥 Клонирование репозитория на сервере

После настройки remote origin, клонирование на любом сервере:

### Шаг 1: Клонирование

```bash
# HTTPS (требует ввода логина/пароля или токена)
git clone https://github.com/YOUR_USERNAME/foodorder-system.git

# SSH (требует настроенного SSH ключа)
git clone git@github.com:YOUR_USERNAME/foodorder-system.git

# С указанием ветки
git clone -b main https://github.com/YOUR_USERNAME/foodorder-system.git

# В конкретную директорию
git clone https://github.com/YOUR_USERNAME/foodorder-system.git /var/www/foodorder
```

### Шаг 2: Переход в директорию проекта

```bash
cd foodorder-system
# или
cd /var/www/foodorder
```

### Шаг 3: Проверка клонирования

```bash
# Проверить текущую ветку
git branch

# Проверить remote
git remote -v

# Проверить последние коммиты
git log --oneline -5

# Проверить статус
git status
```

---

## 🔐 Аутентификация для клонирования

### Вариант 1: HTTPS с Personal Access Token (рекомендуется)

#### GitHub:
1. Перейдите в **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**
2. Нажмите **"Generate new token (classic)"**
3. Выберите scopes: `repo` (полный доступ к репозиториям)
4. Сгенерируйте и скопируйте токен
5. При клонировании используйте токен вместо пароля:
   ```bash
   git clone https://YOUR_TOKEN@github.com/YOUR_USERNAME/foodorder-system.git
   ```

#### GitLab:
1. **Settings** → **Access Tokens**
2. Создайте токен с правами `read_repository` и `write_repository`
3. Используйте при клонировании:
   ```bash
   git clone https://oauth2:YOUR_TOKEN@gitlab.com/YOUR_USERNAME/foodorder-system.git
   ```

### Вариант 2: SSH ключ (для частых операций)

#### Генерация SSH ключа:
```bash
# Генерация ключа (на сервере, где будет клонирование)
ssh-keygen -t ed25519 -C "your_email@example.com"

# Или RSA (если ed25519 не поддерживается)
ssh-keygen -t rsa -b 4096 -C "your_email@example.com"

# Скопируйте публичный ключ
cat ~/.ssh/id_ed25519.pub
# или
cat ~/.ssh/id_rsa.pub
```

#### Добавление ключа в GitHub:
1. **Settings** → **SSH and GPG keys** → **New SSH key**
2. Вставьте содержимое публичного ключа
3. Сохраните

#### Клонирование через SSH:
```bash
git clone git@github.com:YOUR_USERNAME/foodorder-system.git
```

---

## 📦 .gitignore файл

Убедитесь, что в проекте есть правильный `.gitignore`:

```gitignore
# Node modules
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Build outputs
dist/
build/
.next/
out/

# Logs
logs/
*.log

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Database
*.db
*.sqlite
*.sqlite3

# Temporary files
tmp/
temp/
*.tmp

# Coverage
coverage/
.nyc_output/

# Replit specific
.replit
replit.nix
.config/
.upm/
.cache/
.local/

# Database backups (опционально)
*.sql
database_backup.sql
```

---

## 🚀 Автоматизация развертывания

### GitHub Actions (CI/CD)

Создайте файл `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Server

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '20'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Build project
      run: npm run build
    
    - name: Deploy to server
      uses: appleboy/ssh-action@master
      with:
        host: ${{ secrets.SERVER_HOST }}
        username: ${{ secrets.SERVER_USER }}
        key: ${{ secrets.SSH_PRIVATE_KEY }}
        script: |
          cd /var/www/foodorder
          git pull origin main
          npm install
          npm run build
          pm2 restart foodorder
```

---

## 📝 Пример команд для быстрого старта

### Создание репозитория на GitHub и push

```bash
# 1. Создайте репозиторий на GitHub через веб-интерфейс

# 2. На сервере разработки (Replit):
git remote add origin https://github.com/YOUR_USERNAME/foodorder-system.git
git branch -M main
git push -u origin main

# 3. Проверьте
git remote -v
```

### Клонирование на production сервере

```bash
# 1. Подключитесь к серверу
ssh user@your-server.com

# 2. Перейдите в нужную директорию
cd /var/www

# 3. Клонируйте репозиторий
git clone https://github.com/YOUR_USERNAME/foodorder-system.git

# 4. Перейдите в проект
cd foodorder-system

# 5. Установите зависимости
npm install

# 6. Настройте .env
cp .env.example .env
nano .env

# 7. Инициализируйте БД
npm run db:push

# 8. Соберите проект
npm run build

# 9. Запустите с PM2
pm2 start ecosystem.config.js
```

---

## 🔄 Обновление кода на сервере

После внесения изменений и push в репозиторий:

```bash
# На production сервере
cd /var/www/foodorder-system

# Получить изменения
git pull origin main

# Установить новые зависимости (если есть)
npm install

# Применить миграции БД (если есть)
npm run db:push

# Пересобрать проект
npm run build

# Перезапустить приложение
pm2 restart foodorder

# Проверить статус
pm2 status
pm2 logs foodorder --lines 50
```

---

## ⚠️ Важные замечания

### 1. Не коммитить секреты!
Убедитесь, что `.env` в `.gitignore`:
```bash
# Проверить
git status

# Если .env отслеживается, удалите из git:
git rm --cached .env
git commit -m "Remove .env from git"
```

### 2. Создайте .env.example
```bash
# Создайте шаблон без реальных значений
cp .env .env.example

# Отредактируйте .env.example, заменив реальные значения на плейсхолдеры
nano .env.example

# Добавьте в git
git add .env.example
git commit -m "Add .env.example template"
```

Пример `.env.example`:
```env
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/dbname
PGHOST=localhost
PGPORT=5432
PGUSER=username
PGPASSWORD=your_password
PGDATABASE=dbname

# Node Environment
NODE_ENV=development

# Session Configuration
SESSION_SECRET=your_random_secret_key_min_32_characters
```

### 3. Размер репозитория
Если репозиторий большой, проверьте:
```bash
# Размер репозитория
du -sh .git

# Большие файлы
git rev-list --objects --all | \
  git cat-file --batch-check='%(objecttype) %(objectname) %(objectsize) %(rest)' | \
  sed -n 's/^blob //p' | \
  sort --numeric-sort --key=2 | \
  tail -10
```

---

## 📞 Готовая ссылка для клонирования

После выполнения всех шагов, ваша ссылка будет иметь формат:

### GitHub:
```
https://github.com/YOUR_USERNAME/foodorder-system.git
```

### GitLab:
```
https://gitlab.com/YOUR_USERNAME/foodorder-system.git
```

### Bitbucket:
```
https://bitbucket.org/YOUR_USERNAME/foodorder-system.git
```

**Команда для клонирования:**
```bash
git clone https://github.com/YOUR_USERNAME/foodorder-system.git
```

---

## ✅ Контрольный список

- [ ] Репозиторий создан на платформе (GitHub/GitLab/Bitbucket)
- [ ] Remote origin добавлен локально
- [ ] Код успешно отправлен (git push)
- [ ] `.gitignore` настроен правильно
- [ ] `.env` НЕ в репозитории
- [ ] `.env.example` создан и добавлен в репозиторий
- [ ] README.md обновлен (опционально)
- [ ] SSH ключ настроен (для SSH клонирования)
- [ ] Personal Access Token создан (для HTTPS)
- [ ] Репозиторий протестирован клонированием на тестовом сервере

---

**Дата создания:** 27 октября 2025  
**Версия:** 1.0
