# 🚀 Настройка Git репозитория FoodOrder System

## ✅ Статус подготовки

Проект **готов** к публикации в Git репозиторий!

### Что уже сделано:
- ✅ Локальный Git репозиторий инициализирован
- ✅ 5+ коммитов с полной историей разработки
- ✅ `.gitignore` настроен правильно (защита секретов)
- ✅ `.env.example` создан (шаблон конфигурации)
- ✅ Вся документация готова

### Что нужно сделать:
- ❌ Создать репозиторий на GitHub/GitLab/Bitbucket
- ❌ Подключить remote origin
- ❌ Выполнить push кода

---

## ⚡ Быстрая настройка (3 минуты)

### Шаг 1: Создайте репозиторий на GitHub

1. Откройте: **https://github.com/new**
2. Заполните:
   - **Repository name:** `foodorder-system`
   - **Visibility:** Private (рекомендуется)
   - **❌ НЕ добавляйте:** README, .gitignore, license
3. Нажмите **"Create repository"**

### Шаг 2: Подключите репозиторий

```bash
# Замените YOUR_USERNAME на ваш GitHub username
git remote add origin https://github.com/YOUR_USERNAME/foodorder-system.git
git branch -M main
git push -u origin main
```

**При запросе пароля:** используйте Personal Access Token
- Создать: https://github.com/settings/tokens/new
- Scope: выберите `repo`
- Используйте токен вместо пароля

### Шаг 3: Получите ссылку для клонирования

После успешного push:
```
https://github.com/YOUR_USERNAME/foodorder-system.git
```

---

## 📥 Клонирование на production сервере

```bash
# 1. Клонируйте проект
git clone https://github.com/YOUR_USERNAME/foodorder-system.git
cd foodorder-system

# 2. Установите зависимости
npm install

# 3. Настройте окружение
cp .env.example .env
nano .env  # Отредактируйте параметры

# 4. Инициализируйте базу данных
npm run db:push

# 5. Соберите проект
npm run build

# 6. Запустите приложение
pm2 start ecosystem.config.js
```

---

## 📚 Документация

| Файл | Описание |
|------|----------|
| **QUICK_GIT_SETUP.md** | Быстрая настройка Git (3 минуты) |
| **GIT_SETUP.md** | Полная инструкция по Git |
| **DEPLOYMENT.md** | Развертывание на локальном сервере |
| **LOCAL_SERVER_SETUP.md** | Адаптация для локального сервера |
| **.env.example** | Шаблон конфигурации |

---

## 🔑 Аутентификация

### Personal Access Token (HTTPS)
1. https://github.com/settings/tokens/new
2. Note: `FoodOrder Deployment`
3. Scopes: ✅ `repo`
4. Generate и копируйте токен
5. Используйте как пароль при git push

### SSH ключ (рекомендуется)
```bash
# Генерация ключа
ssh-keygen -t ed25519 -C "your_email@example.com"

# Копирование публичного ключа
cat ~/.ssh/id_ed25519.pub

# Добавьте в GitHub:
# https://github.com/settings/ssh/new
```

---

## ⚠️ Важно

### Проверьте перед push:
```bash
# .env НЕ должен отображаться
git status | grep .env

# Если отображается, удалите:
git rm --cached .env
```

### Безопасность:
- ✅ `.env` в `.gitignore`
- ✅ `.env.example` без секретов
- ✅ Используйте Private репозиторий
- ✅ Используйте Personal Access Token, не пароль

---

## 🎯 Итоговая ссылка

После выполнения всех шагов:

```
https://github.com/YOUR_USERNAME/foodorder-system.git
```

**Команда для клонирования:**
```bash
git clone https://github.com/YOUR_USERNAME/foodorder-system.git
```

---

## 🆘 Помощь

**Проблемы?** Читайте:
- `GIT_SETUP.md` - Полная инструкция
- `QUICK_GIT_SETUP.md` - Решение проблем

**Развертывание?** Читайте:
- `DEPLOYMENT.md` - Полная инструкция по установке
- `LOCAL_SERVER_SETUP.md` - Совместимость модулей

---

**Версия:** 1.0  
**Дата:** 27 октября 2025  
**Статус:** Готово к публикации ✅
