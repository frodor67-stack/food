# ⚡ Быстрая настройка Git репозитория

## 🎯 Текущий статус
✅ Локальный Git репозиторий инициализирован  
❌ Удаленный репозиторий (remote) не настроен  
✅ Есть 5+ коммитов с историей  
✅ `.gitignore` настроен правильно  
✅ `.env.example` создан

---

## 📋 Быстрый старт (3 минуты)

### 1️⃣ Создайте репозиторий на GitHub

**Веб-интерфейс:**
1. Откройте https://github.com/new
2. Repository name: `foodorder-system`
3. Visibility: **Private** (рекомендуется)
4. ❌ **НЕ** добавляйте README, .gitignore, license
5. Нажмите **"Create repository"**

### 2️⃣ Подключите репозиторий (выберите один вариант)

#### Вариант A: HTTPS (проще, требует токен)
```bash
# Замените YOUR_USERNAME на ваш GitHub username
git remote add origin https://github.com/YOUR_USERNAME/foodorder-system.git
git branch -M main
git push -u origin main
```

При запросе пароля используйте **Personal Access Token** (не пароль от GitHub):
- Создать токен: https://github.com/settings/tokens/new
- Scope: выберите `repo` (full control of private repositories)
- Скопируйте токен и используйте вместо пароля

#### Вариант B: SSH (быстрее, требует настройку ключа)
```bash
# 1. Сгенерируйте SSH ключ (если его нет)
ssh-keygen -t ed25519 -C "your_email@example.com"

# 2. Скопируйте публичный ключ
cat ~/.ssh/id_ed25519.pub

# 3. Добавьте ключ в GitHub:
# https://github.com/settings/ssh/new

# 4. Подключите репозиторий
git remote add origin git@github.com:YOUR_USERNAME/foodorder-system.git
git branch -M main
git push -u origin main
```

### 3️⃣ Проверьте подключение
```bash
# Проверить remote
git remote -v

# Должно показать:
# origin  https://github.com/YOUR_USERNAME/foodorder-system.git (fetch)
# origin  https://github.com/YOUR_USERNAME/foodorder-system.git (push)
```

---

## 🌐 Ссылка для клонирования

После выполнения шагов выше, ваша ссылка:

### HTTPS (рекомендуется для большинства случаев):
```
https://github.com/YOUR_USERNAME/foodorder-system.git
```

### SSH (для частых операций):
```
git@github.com:YOUR_USERNAME/foodorder-system.git
```

---

## 📥 Клонирование на сервере

### Основная команда:
```bash
# HTTPS
git clone https://github.com/YOUR_USERNAME/foodorder-system.git

# SSH
git clone git@github.com:YOUR_USERNAME/foodorder-system.git

# В конкретную директорию
git clone https://github.com/YOUR_USERNAME/foodorder-system.git /var/www/foodorder
```

### Полный пример для production сервера:
```bash
# 1. Подключитесь к серверу
ssh user@your-server.com

# 2. Клонируйте проект
cd /var/www
git clone https://github.com/YOUR_USERNAME/foodorder-system.git
cd foodorder-system

# 3. Установите зависимости
npm install

# 4. Настройте окружение
cp .env.example .env
nano .env  # Отредактируйте параметры

# 5. Инициализируйте БД
npm run db:push

# 6. Соберите проект
npm run build

# 7. Запустите
pm2 start ecosystem.config.js
```

---

## 🔑 Аутентификация

### Вариант 1: Personal Access Token (HTTPS)

**Создание токена:**
1. https://github.com/settings/tokens/new
2. Note: `FoodOrder Deployment`
3. Expiration: `90 days` (или больше)
4. Select scopes: ✅ `repo`
5. Generate token
6. **Скопируйте токен!** (показывается только один раз)

**Использование:**
```bash
# При клонировании
git clone https://YOUR_TOKEN@github.com/YOUR_USERNAME/foodorder-system.git

# Или сохраните credentials
git config credential.helper store
git pull  # Введите токен как пароль
```

### Вариант 2: SSH ключ (рекомендуется для автоматизации)

**Настройка:**
```bash
# На сервере
ssh-keygen -t ed25519 -C "server@foodorder"
cat ~/.ssh/id_ed25519.pub  # Скопируйте вывод

# Добавьте в GitHub:
# https://github.com/settings/ssh/new

# Тест подключения
ssh -T git@github.com
# Должно показать: Hi YOUR_USERNAME! You've successfully authenticated...
```

---

## 🔄 Обновление кода на сервере

После внесения изменений в код:

```bash
# На development сервере (Replit)
git add .
git commit -m "Update features"
git push origin main

# На production сервере
cd /var/www/foodorder-system
git pull origin main
npm install  # Если обновились зависимости
npm run db:push  # Если обновилась схема БД
npm run build
pm2 restart foodorder
```

---

## 📝 Готовые команды для копирования

### Полная настройка за 30 секунд:

**На Replit (или сервере разработки):**
```bash
# ЗАМЕНИТЕ YOUR_USERNAME И YOUR_TOKEN
export GITHUB_USER="YOUR_USERNAME"
export GITHUB_TOKEN="YOUR_TOKEN"

# Добавить remote и push
git remote add origin https://${GITHUB_TOKEN}@github.com/${GITHUB_USER}/foodorder-system.git
git branch -M main
git push -u origin main

echo "✅ Репозиторий готов!"
echo "Ссылка для клонирования: https://github.com/${GITHUB_USER}/foodorder-system.git"
```

**На production сервере:**
```bash
# ЗАМЕНИТЕ YOUR_USERNAME
export GITHUB_USER="YOUR_USERNAME"

# Клонирование и настройка
git clone https://github.com/${GITHUB_USER}/foodorder-system.git /var/www/foodorder
cd /var/www/foodorder
npm install
cp .env.example .env
echo "⚠️  Отредактируйте .env файл с вашими настройками"
nano .env
```

---

## ⚠️ Важные проверки перед push

### Убедитесь, что .env НЕ в репозитории:
```bash
# Проверка
git status | grep .env

# Если .env отображается, удалите его из git:
git rm --cached .env
git commit -m "Remove .env from repository"

# Убедитесь, что .env в .gitignore
grep "^\.env" .gitignore
```

### Проверьте размер репозитория:
```bash
# Размер .git директории
du -sh .git

# Если больше 100MB, возможно есть большие файлы
# Найдите их:
git rev-list --objects --all | \
  git cat-file --batch-check='%(objecttype) %(objectname) %(objectsize) %(rest)' | \
  sed -n 's/^blob //p' | sort -k2 -n -r | head -10
```

---

## 🎓 Альтернативные платформы

### GitLab
```bash
git remote add origin https://gitlab.com/YOUR_USERNAME/foodorder-system.git
git push -u origin main
```
Ссылка: `https://gitlab.com/YOUR_USERNAME/foodorder-system.git`

### Bitbucket
```bash
git remote add origin https://YOUR_USERNAME@bitbucket.org/YOUR_USERNAME/foodorder-system.git
git push -u origin main
```
Ссылка: `https://bitbucket.org/YOUR_USERNAME/foodorder-system.git`

---

## 🆘 Решение проблем

### "remote origin already exists"
```bash
# Удалите старый remote
git remote remove origin

# Добавьте новый
git remote add origin https://github.com/YOUR_USERNAME/foodorder-system.git
```

### "failed to push some refs"
```bash
# Если на GitHub случайно создали README
git pull origin main --allow-unrelated-histories
git push -u origin main
```

### "Authentication failed"
```bash
# Для HTTPS: используйте Personal Access Token вместо пароля
# Для SSH: проверьте ключ
ssh -T git@github.com
```

### "Permission denied (publickey)"
```bash
# Проверьте SSH ключ
ssh-add -l

# Если пусто, добавьте ключ
ssh-add ~/.ssh/id_ed25519
```

---

## ✅ Контрольный список

- [ ] Репозиторий создан на GitHub/GitLab/Bitbucket
- [ ] Remote origin добавлен локально
- [ ] Код успешно отправлен (`git push`)
- [ ] `.env` в `.gitignore` (НЕ коммитится)
- [ ] `.env.example` создан и добавлен
- [ ] Personal Access Token создан (для HTTPS)
- [ ] ИЛИ SSH ключ настроен (для SSH)
- [ ] Ссылка для клонирования получена
- [ ] Протестировано клонирование на тестовом сервере

---

## 📞 Итоговая ссылка

После выполнения всех шагов, ваша финальная ссылка для клонирования:

```
https://github.com/YOUR_USERNAME/foodorder-system.git
```

**Команда для клонирования:**
```bash
git clone https://github.com/YOUR_USERNAME/foodorder-system.git
```

---

**Создано:** 27 октября 2025  
**Версия:** 1.0  
**Время настройки:** ~3 минуты
