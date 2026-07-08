# 📊 Импорт Production базы данных на локальный сервер

## 📦 Информация о бэкапе

**Файл:** `production_database_backup_20251027_140621.sql`  
**Размер:** 4.4 MB  
**Записей:** 1318 строк SQL  
**PostgreSQL версия:** 16.9

### Содержимое базы данных:

| Таблица | Записей | Описание |
|---------|---------|----------|
| **users** | 702 | Пользователи системы (сотрудники, админы, операторы) |
| **organizations** | 26 | Организации |
| **pickup_locations** | 8 | Точки выдачи заказов |
| **orders** | 12 | Заказы на питание |
| **menu_items** | 6 | Пункты меню |
| **order_items** | 0 | Позиции в заказах |
| **sessions** | N/A | Активные сессии (можно не импортировать) |

**Общий размер данных:** ~4.7 MB

---

## 🚀 Импорт базы данных

### Предварительные требования:

- ✅ PostgreSQL 14+ установлен и запущен
- ✅ База данных `foodorder` создана
- ✅ Пользователь БД создан с правами доступа
- ✅ Файл бэкапа скопирован на сервер

---

## 📥 Способ 1: Полный импорт (рекомендуется)

### Шаг 1: Подготовка базы данных

```bash
# Подключитесь к PostgreSQL
sudo -u postgres psql

# Создайте базу данных (если еще не создана)
CREATE DATABASE foodorder;

# Создайте пользователя (если еще не создан)
CREATE USER foodorder_user WITH PASSWORD 'your_secure_password';

# Предоставьте права
GRANT ALL PRIVILEGES ON DATABASE foodorder TO foodorder_user;

# Для PostgreSQL 15+
\c foodorder
GRANT ALL ON SCHEMA public TO foodorder_user;

# Выход
\q
```

### Шаг 2: Импорт бэкапа

```bash
# Импорт с использованием psql
psql -h localhost -U foodorder_user -d foodorder -f production_database_backup_20251027_140621.sql

# ИЛИ если вы postgres суперпользователь:
sudo -u postgres psql -d foodorder -f production_database_backup_20251027_140621.sql
```

### Шаг 3: Проверка импорта

```bash
# Подключитесь к базе данных
psql -h localhost -U foodorder_user -d foodorder

# Проверьте таблицы
\dt

# Проверьте количество записей
SELECT 
  'users' as table_name, COUNT(*) as records FROM users
UNION ALL
SELECT 'organizations', COUNT(*) FROM organizations
UNION ALL
SELECT 'pickup_locations', COUNT(*) FROM pickup_locations
UNION ALL
SELECT 'orders', COUNT(*) FROM orders;

# Выход
\q
```

**Ожидаемый результат:**
```
table_name         | records
-------------------+---------
users              | 702
organizations      | 26
pickup_locations   | 8
orders             | 12
```

---

## 📥 Способ 2: Импорт через переменную окружения

Если у вас настроена переменная `DATABASE_URL`:

```bash
# Установите переменную окружения
export DATABASE_URL="postgresql://foodorder_user:password@localhost:5432/foodorder"

# Импорт напрямую
psql $DATABASE_URL -f production_database_backup_20251027_140621.sql

# Проверка
psql $DATABASE_URL -c "SELECT COUNT(*) FROM users;"
```

---

## 📥 Способ 3: Импорт с очисткой существующих данных

Если база уже содержит данные и нужно заменить их:

```bash
# ВНИМАНИЕ: Это удалит все существующие данные!

# 1. Подключитесь к базе
psql -h localhost -U foodorder_user -d foodorder

# 2. Удалите все таблицы
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO foodorder_user;

# 3. Выйдите
\q

# 4. Импортируйте бэкап
psql -h localhost -U foodorder_user -d foodorder -f production_database_backup_20251027_140621.sql
```

---

## 🔐 Важные моменты безопасности

### 1. Пароли пользователей

⚠️ **ВАЖНО:** Бэкап содержит пароли пользователей в том виде, в котором они были сохранены в production.

**Дефолтный пароль для новых сотрудников:** `123456`

**Проверка паролей в бэкапе:**
```bash
# Посмотреть, какие пароли используются (для анализа)
grep "COPY public.users" production_database_backup_20251027_140621.sql -A 50 | grep -o "123456" | wc -l
```

**После импорта рекомендуется:**
```sql
-- Подключитесь к базе
psql -h localhost -U foodorder_user -d foodorder

-- Сброс пароля для конкретного администратора
UPDATE users 
SET password = 'новый_пароль', needs_password_setup = true 
WHERE username = 'admin';

-- Или сброс всех паролей на дефолтный (потребуют смены при входе)
UPDATE users 
SET password = '123456', needs_password_setup = true 
WHERE role IN ('user', 'admin', 'operator');
```

### 2. Сессии

Бэкап содержит активные сессии из production. Рекомендуется их очистить:

```sql
-- Очистка старых сессий
DELETE FROM sessions;

-- ИЛИ полная очистка сессий после импорта
TRUNCATE sessions;
```

---

## 🧪 Тестирование после импорта

### 1. Проверка структуры

```bash
psql -h localhost -U foodorder_user -d foodorder
```

```sql
-- Список всех таблиц
\dt

-- Информация о таблице users
\d users

-- Проверка foreign keys
\d orders
```

### 2. Проверка данных

```sql
-- Проверка пользователей по ролям
SELECT role, COUNT(*) as count 
FROM users 
GROUP BY role;

-- Проверка организаций
SELECT id, name, active 
FROM organizations 
ORDER BY name;

-- Проверка точек выдачи
SELECT id, name, active 
FROM pickup_locations 
ORDER BY name;

-- Проверка заказов
SELECT 
  DATE(created_at) as order_date,
  meal_type,
  status,
  COUNT(*) as count
FROM orders
GROUP BY DATE(created_at), meal_type, status
ORDER BY order_date DESC;
```

### 3. Проверка входа в систему

```bash
# Запустите приложение
npm run dev

# Откройте браузер
# http://localhost:5000

# Попробуйте войти с тестовым пользователем
# Username: admin (или любой из users)
# Password: 123456 (дефолтный пароль)
```

---

## 🔄 Обновление данных из production

Если нужно периодически обновлять локальную базу данных из production:

### Создание скрипта автоматического импорта:

```bash
#!/bin/bash
# import_production_db.sh

DB_NAME="foodorder"
DB_USER="foodorder_user"
BACKUP_FILE="$1"

if [ -z "$BACKUP_FILE" ]; then
    echo "Usage: ./import_production_db.sh <backup_file.sql>"
    exit 1
fi

echo "🔄 Импорт production базы данных..."

# Backup текущей локальной БД (на всякий случай)
echo "📦 Создание бэкапа текущей БД..."
pg_dump -U $DB_USER $DB_NAME > local_backup_before_import_$(date +%Y%m%d_%H%M%S).sql

# Очистка базы
echo "🗑️  Очистка базы данных..."
psql -U $DB_USER -d $DB_NAME -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Импорт
echo "📥 Импорт production данных..."
psql -U $DB_USER -d $DB_NAME -f "$BACKUP_FILE"

# Очистка сессий
echo "🧹 Очистка старых сессий..."
psql -U $DB_USER -d $DB_NAME -c "TRUNCATE sessions;"

echo "✅ Импорт завершен!"
echo "📊 Проверка количества записей..."
psql -U $DB_USER -d $DB_NAME -c "
  SELECT 'users' as table_name, COUNT(*) FROM users
  UNION ALL SELECT 'organizations', COUNT(*) FROM organizations
  UNION ALL SELECT 'pickup_locations', COUNT(*) FROM pickup_locations
  UNION ALL SELECT 'orders', COUNT(*) FROM orders;
"
```

Использование:
```bash
chmod +x import_production_db.sh
./import_production_db.sh production_database_backup_20251027_140621.sql
```

---

## 🛠️ Решение проблем

### Проблема 1: "permission denied for schema public"

```sql
-- Подключитесь как postgres
sudo -u postgres psql -d foodorder

-- Предоставьте права
GRANT ALL ON SCHEMA public TO foodorder_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO foodorder_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO foodorder_user;
```

### Проблема 2: "relation already exists"

```bash
# База уже содержит таблицы, используйте очистку:
psql -U foodorder_user -d foodorder -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Затем импортируйте снова
psql -U foodorder_user -d foodorder -f production_database_backup_20251027_140621.sql
```

### Проблема 3: Ошибки кодировки

```bash
# Убедитесь, что база создана с правильной кодировкой
createdb -U postgres -E UTF8 -T template0 foodorder

# ИЛИ
CREATE DATABASE foodorder 
  ENCODING 'UTF8' 
  LC_COLLATE='en_US.UTF-8' 
  LC_CTYPE='en_US.UTF-8' 
  TEMPLATE=template0;
```

### Проблема 4: "pg_dump version mismatch"

```bash
# Проверьте версии
pg_dump --version
psql --version

# Если версии сильно отличаются, обновите PostgreSQL
# Или используйте pg_restore вместо psql
```

---

## 📋 Дополнительные операции

### Экспорт только структуры (без данных)

```bash
pg_dump --schema-only -f structure_only.sql
```

### Экспорт только данных (без структуры)

```bash
pg_dump --data-only -f data_only.sql
```

### Экспорт конкретных таблиц

```bash
# Только пользователи и организации
pg_dump -t users -t organizations -f users_orgs_backup.sql
```

### Экспорт в формате custom (сжатый)

```bash
# Экспорт
pg_dump -Fc -f production_backup.dump

# Импорт
pg_restore -d foodorder production_backup.dump
```

---

## 📊 Статистика базы данных

После импорта проверьте статистику:

```sql
-- Размер базы данных
SELECT pg_size_pretty(pg_database_size('foodorder'));

-- Размер каждой таблицы
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Количество записей в каждой таблице
SELECT 
  schemaname,
  tablename,
  n_tup_ins as inserted,
  n_tup_upd as updated,
  n_tup_del as deleted
FROM pg_stat_user_tables
WHERE schemaname = 'public';
```

---

## ✅ Контрольный список импорта

- [ ] PostgreSQL установлен и запущен
- [ ] База данных `foodorder` создана
- [ ] Пользователь БД создан с правами
- [ ] Файл бэкапа скопирован на сервер
- [ ] Бэкап импортирован успешно
- [ ] Проверено количество записей в таблицах
- [ ] Старые сессии очищены
- [ ] Протестирован вход в систему
- [ ] Проверены права доступа к таблицам
- [ ] Создан локальный бэкап (на всякий случай)

---

## 🎯 Тестовые учетные данные

После импорта вы можете войти в систему с этими учетными данными:

### SuperAdmin (полный доступ):
- Найдите в базе: `SELECT username FROM users WHERE role = 'superadmin' LIMIT 1;`
- Пароль по умолчанию: `123456` (потребует смены)

### Admin (администратор организации):
- Найдите в базе: `SELECT username FROM users WHERE role = 'admin' LIMIT 1;`
- Пароль по умолчанию: `123456`

### User (обычный сотрудник):
- Найдите в базе: `SELECT username FROM users WHERE role = 'user' LIMIT 1;`
- Пароль по умолчанию: `123456`

### Operator (оператор выдачи):
- Найдите в базе: `SELECT username FROM users WHERE role = 'operator' LIMIT 1;`
- Пароль по умолчанию: `123456`

---

**Дата создания бэкапа:** 27 октября 2025, 14:06 UTC  
**Версия PostgreSQL:** 16.9  
**Размер файла:** 4.4 MB  
**Статус:** ✅ Готов к импорту
