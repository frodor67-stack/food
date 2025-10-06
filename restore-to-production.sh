#!/bin/bash

echo "======================================"
echo "Восстановление данных в Production БД"
echo "======================================"
echo ""

# Проверка наличия backup файла
if [ ! -f "database_backup.sql" ]; then
    echo "❌ Файл database_backup.sql не найден!"
    exit 1
fi

echo "📋 Инструкция:"
echo ""
echo "1. Откройте Deployment (Published app) settings в Replit"
echo "2. Скопируйте значение переменной PRODUCTION_DATABASE_URL"
echo "   (или найдите Production DATABASE_URL в secrets)"
echo "3. Вставьте его ниже и нажмите Enter"
echo ""
echo -n "Введите Production DATABASE_URL: "
read -r PROD_DB_URL

if [ -z "$PROD_DB_URL" ]; then
    echo "❌ DATABASE_URL не указан!"
    exit 1
fi

echo ""
echo "🔄 Восстановление данных..."
echo ""

# Восстановление данных
psql "$PROD_DB_URL" < database_backup.sql

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Данные успешно восстановлены в Production базу!"
    echo ""
    echo "Проверьте результат:"
    echo "psql \"$PROD_DB_URL\" -c 'SELECT COUNT(*) FROM users;'"
else
    echo ""
    echo "❌ Ошибка при восстановлении данных"
    exit 1
fi
