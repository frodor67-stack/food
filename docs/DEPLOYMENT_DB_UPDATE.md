# Инструкция по обновлению структуры базы данных на Production сервере

## ⚠️ ВАЖНО: Всегда делайте резервную копию перед обновлением!

---

## Пошаговая инструкция

### 1. Создайте резервную копию базы данных

```bash
# Перейдите в директорию для бэкапов
cd /home/your-user/backups

# Создайте бэкап с текущей датой
export BACKUP_DATE=$(date +%Y%m%d_%H%M%S)
pg_dump $DATABASE_URL > foodorder_backup_${BACKUP_DATE}.sql

# Или если DATABASE_URL не экспортирована:
pg_dump -h localhost -U postgres -d foodorder > foodorder_backup_${BACKUP_DATE}.sql

# Проверьте, что файл создан и не пустой
ls -lh foodorder_backup_${BACKUP_DATE}.sql
```

**Сохраните имя файла бэкапа** - он понадобится для отката!

---

### 2. Получите новую версию кода с GitHub

```bash
# Перейдите в директорию приложения
cd /path/to/foodorder

# Сохраните локальные изменения (если есть)
git stash

# Получите последнюю версию
git pull origin main

# Восстановите локальные изменения (если нужно)
git stash pop

# Установите новые зависимости (если package.json изменился)
npm install
```

---

### 3. Проверьте изменения в схеме базы данных

```bash
# Посмотрите, что изменилось в схеме
git diff HEAD~1 shared/schema.ts

# Или сравните с конкретным коммитом
git diff <старый_коммит> HEAD shared/schema.ts
```

**Обратите внимание на:**
- Новые таблицы
- Новые колонки
- Изменения типов данных
- Удаленные таблицы/колонки

---

### 4. Примените изменения схемы к базе данных

#### Вариант A: Автоматическое применение (рекомендуется)

```bash
# Убедитесь, что DATABASE_URL настроена
echo $DATABASE_URL

# Если не настроена, экспортируйте её:
export DATABASE_URL="postgresql://user:password@localhost:5432/foodorder"

# Примените изменения схемы
npm run db:push
```

Команда покажет список изменений и попросит подтверждение.

**Если возникает ошибка** или конфликт:

```bash
# Принудительное применение (использовать осторожно!)
npm run db:push -- --force
```

#### Вариант B: Генерация и применение миграций вручную

```bash
# Сгенерировать SQL миграцию
npx drizzle-kit generate

# Посмотрите сгенерированную миграцию
cat migrations/0001_migration.sql

# Примените миграцию вручную (если уверены)
psql $DATABASE_URL < migrations/0001_migration.sql
```

---

### 5. Проверьте структуру базы данных

```bash
# Подключитесь к базе
psql $DATABASE_URL

# Проверьте список таблиц
\dt

# Проверьте структуру конкретной таблицы (например, smtp_settings)
\d smtp_settings

# Проверьте данные
SELECT * FROM smtp_settings LIMIT 5;

# Выход из psql
\q
```

---

### 6. Пересоберите и перезапустите приложение

```bash
# Соберите production версию
npm run build

# Перезапустите сервис

# Если используете PM2:
pm2 restart foodorder
pm2 logs foodorder --lines 50

# Если используете systemd:
sudo systemctl restart foodorder
sudo journalctl -u foodorder -n 50 -f

# Если используете screen/tmux:
# Остановите старый процесс (Ctrl+C)
npm start
```

---

### 7. Проверьте работу приложения

```bash
# Проверьте, что сервер запустился
curl http://localhost:5000/api/health

# Проверьте логи на наличие ошибок
pm2 logs foodorder --lines 100 | grep ERROR
```

**В браузере:**
1. Откройте приложение
2. Попробуйте сохранить настройки SMTP
3. Проверьте, что данные сохраняются

---

## 🔄 Откат изменений (если что-то пошло не так)

### Откат базы данных

```bash
# Остановите приложение
pm2 stop foodorder
# или
sudo systemctl stop foodorder

# Восстановите бэкап
psql $DATABASE_URL < /home/your-user/backups/foodorder_backup_YYYYMMDD_HHMMSS.sql

# Или если нужно удалить БД и создать заново:
psql -h localhost -U postgres << EOF
DROP DATABASE foodorder;
CREATE DATABASE foodorder;
\c foodorder
\i /home/your-user/backups/foodorder_backup_YYYYMMDD_HHMMSS.sql
EOF
```

### Откат кода

```bash
# Вернитесь к предыдущей версии
cd /path/to/foodorder
git reset --hard HEAD~1

# Или к конкретному коммиту
git reset --hard <commit_hash>

# Переустановите зависимости
npm install

# Пересоберите
npm run build

# Перезапустите
pm2 restart foodorder
```

---

## 📋 Чеклист перед обновлением

- [ ] Резервная копия базы данных создана
- [ ] Знаю имя файла бэкапа
- [ ] Код обновлен через git pull
- [ ] Зависимости установлены (npm install)
- [ ] Проверил изменения в schema.ts
- [ ] DATABASE_URL настроена правильно
- [ ] Есть доступ к серверу БД
- [ ] Приложение можно остановить на 2-5 минут

---

## 🚨 Частые проблемы и решения

### Проблема: "npm run db:push" не работает

**Решение:**
```bash
# Убедитесь, что DATABASE_URL корректна
echo $DATABASE_URL

# Проверьте подключение к БД
psql $DATABASE_URL -c "SELECT version();"

# Попробуйте с --force
npm run db:push -- --force
```

### Проблема: "relation already exists"

**Решение:**
```bash
# Таблица уже существует - это нормально
# Используйте --force для пропуска существующих таблиц
npm run db:push -- --force
```

### Проблема: "column already exists"

**Решение:**
Это означает, что колонка уже добавлена. Можно игнорировать или применить с --force.

### Проблема: Настройки SMTP не сохраняются после обновления

**Диагностика:**
```bash
# Проверьте, что таблица существует
psql $DATABASE_URL -c "\d smtp_settings"

# Проверьте права пользователя БД
psql $DATABASE_URL -c "SELECT has_table_privilege('smtp_settings', 'INSERT');"

# Проверьте логи приложения
pm2 logs foodorder | grep -i "smtp"
```

---

## 📞 Если нужна помощь

1. Сохраните **логи ошибок**: `pm2 logs foodorder --lines 200 > error.log`
2. Проверьте **версию БД**: `psql $DATABASE_URL -c "SELECT version();"`
3. Проверьте **схему таблицы**: `psql $DATABASE_URL -c "\d smtp_settings"`
4. Отправьте эту информацию для анализа

---

## ✅ Автоматизация через скрипт

Можно создать скрипт для автоматизации процесса:

```bash
#!/bin/bash
# update-db.sh

set -e  # Остановить при ошибке

echo "📦 Обновление FoodOrder..."

# 1. Бэкап
BACKUP_FILE="foodorder_backup_$(date +%Y%m%d_%H%M%S).sql"
echo "💾 Создание бэкапа: $BACKUP_FILE"
pg_dump $DATABASE_URL > ~/backups/$BACKUP_FILE

# 2. Обновление кода
echo "📥 Получение обновлений..."
git pull origin main

# 3. Установка зависимостей
echo "📦 Установка зависимостей..."
npm install

# 4. Обновление БД
echo "🗄️  Обновление базы данных..."
npm run db:push

# 5. Сборка
echo "🔨 Сборка приложения..."
npm run build

# 6. Перезапуск
echo "🔄 Перезапуск сервиса..."
pm2 restart foodorder

echo "✅ Обновление завершено!"
echo "📝 Бэкап сохранен: ~/backups/$BACKUP_FILE"
```

Сохраните как `update-db.sh`, дайте права:
```bash
chmod +x update-db.sh
./update-db.sh
```

---

**Дата создания инструкции:** 29 октября 2025
