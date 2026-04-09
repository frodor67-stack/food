#!/bin/bash
# Скрипт диагностики проблем FoodOrder после обновления
# Запуск: bash ДИАГНОСТИКА_ПРОБЛЕМ.sh

echo "=================================="
echo "ДИАГНОСТИКА СИСТЕМЫ FOODORDER"
echo "=================================="
echo ""

# Цвета для вывода
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Функция проверки
check_status() {
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓${NC} $1"
        return 0
    else
        echo -e "${RED}✗${NC} $1"
        return 1
    fi
}

echo "1. ПРОВЕРКА ДИРЕКТОРИЙ И ФАЙЛОВ"
echo "================================="
cd /home/frodor/foodorder/ 2>/dev/null
check_status "Переход в /home/frodor/foodorder/"

test -f package.json
check_status "Файл package.json существует"

test -f package-lock.json
check_status "Файл package-lock.json существует"

test -d node_modules
check_status "Директория node_modules существует"

test -d dist
check_status "Директория dist существует (собранный код)"

echo ""
echo "2. ПРОВЕРКА КРИТИЧЕСКИХ ПАКЕТОВ"
echo "================================="

test -d node_modules/basic-ftp
check_status "Пакет basic-ftp установлен"

test -d node_modules/@neondatabase/serverless
check_status "Пакет @neondatabase/serverless установлен"

test -d node_modules/ws
check_status "Пакет ws установлен"

test -d node_modules/express
check_status "Пакет express установлен"

test -d node_modules/drizzle-orm
check_status "Пакет drizzle-orm установлен"

test -d node_modules/node-cron
check_status "Пакет node-cron установлен"

test -d node_modules/nodemailer
check_status "Пакет nodemailer установлен"

test -d node_modules/qrcode
check_status "Пакет qrcode установлен"

test -d node_modules/exceljs
check_status "Пакет exceljs установлен"

echo ""
echo "3. ВЕРСИИ КРИТИЧЕСКИХ ПАКЕТОВ"
echo "================================="
npm list basic-ftp 2>/dev/null | grep basic-ftp
npm list @neondatabase/serverless 2>/dev/null | grep serverless
npm list ws 2>/dev/null | grep ws
npm list express 2>/dev/null | grep express

echo ""
echo "4. ОБЩЕЕ КОЛИЧЕСТВО УСТАНОВЛЕННЫХ ПАКЕТОВ"
echo "==========================================="
PACKAGE_COUNT=$(ls -d node_modules/*/ 2>/dev/null | wc -l)
echo "Установлено пакетов: $PACKAGE_COUNT"
if [ $PACKAGE_COUNT -gt 400 ]; then
    echo -e "${GREEN}✓${NC} Достаточно пакетов (ожидается 500-700)"
else
    echo -e "${RED}✗${NC} Мало пакетов! Выполните: npm install"
fi

echo ""
echo "5. ПРОВЕРКА НОВЫХ ФАЙЛОВ ИЗ ОБНОВЛЕНИЯ"
echo "======================================="
test -f client/src/components/LoadingDialog.tsx
check_status "Новый файл LoadingDialog.tsx существует"

grep -q "generatingQRCodes" client/src/translations/ru.ts 2>/dev/null
check_status "Обновлены переводы в ru.ts"

grep -q "testingConnection" client/src/translations/en.ts 2>/dev/null
check_status "Обновлены переводы в en.ts"

echo ""
echo "6. ПРОВЕРКА PM2 СТАТУСА"
echo "========================"
pm2 list | grep foodorder
PM2_STATUS=$(pm2 list | grep foodorder | grep -o "online\|stopped\|errored" | head -1)

if [ "$PM2_STATUS" == "online" ]; then
    echo -e "${GREEN}✓${NC} Статус PM2: online"
else
    echo -e "${RED}✗${NC} Статус PM2: $PM2_STATUS (должно быть online)"
fi

echo ""
echo "7. ПРОВЕРКА ПОСЛЕДНИХ ЛОГОВ (последние 10 строк)"
echo "=================================================="
pm2 logs foodorder --lines 10 --nostream 2>/dev/null

echo ""
echo "8. ПРОВЕРКА ОШИБОК В ЛОГАХ"
echo "============================"
ERROR_COUNT=$(pm2 logs foodorder --err --lines 50 --nostream 2>/dev/null | grep -i "error" | wc -l)
echo "Найдено ошибок в последних 50 строках: $ERROR_COUNT"

if [ $ERROR_COUNT -eq 0 ]; then
    echo -e "${GREEN}✓${NC} Ошибок не обнаружено"
else
    echo -e "${RED}✗${NC} Обнаружены ошибки, проверьте логи:"
    echo "    pm2 logs foodorder --err --lines 50"
fi

# Проверка конкретных ошибок
if pm2 logs foodorder --err --lines 100 --nostream 2>/dev/null | grep -q "Cannot find package 'postgres'"; then
    echo -e "${RED}✗${NC} Ошибка: Cannot find package 'postgres'"
    echo "    Решение: npm install"
fi

if pm2 logs foodorder --err --lines 100 --nostream 2>/dev/null | grep -q "Cannot find package 'basic-ftp'"; then
    echo -e "${RED}✗${NC} Ошибка: Cannot find package 'basic-ftp'"
    echo "    Решение: npm install"
fi

echo ""
echo "9. ПРОВЕРКА API"
echo "================"
API_RESPONSE=$(curl -s http://localhost:5000/api/health 2>/dev/null)
if [ "$API_RESPONSE" == '{"status":"ok"}' ]; then
    echo -e "${GREEN}✓${NC} API отвечает корректно: $API_RESPONSE"
else
    echo -e "${RED}✗${NC} API не отвечает или неправильный ответ: $API_RESPONSE"
    echo "    Ожидается: {\"status\":\"ok\"}"
fi

echo ""
echo "10. ПРОВЕРКА ПОДКЛЮЧЕНИЯ К БД"
echo "=============================="
if psql -U postgres -h localhost -d foodorder_db -c "SELECT 1;" > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} Подключение к PostgreSQL работает"
else
    echo -e "${RED}✗${NC} Не удается подключиться к PostgreSQL"
    echo "    Проверьте: sudo systemctl status postgresql"
fi

# Проверка таблиц FTP
TABLE_CHECK=$(psql -U postgres -h localhost -d foodorder_db -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_name IN ('ftp_sync_settings', 'sync_logs');" 2>/dev/null | tr -d ' ')
if [ "$TABLE_CHECK" == "2" ]; then
    echo -e "${GREEN}✓${NC} Таблицы FTP синхронизации существуют"
else
    echo -e "${YELLOW}⚠${NC} Таблицы FTP не найдены. Выполните: npm run db:push"
fi

echo ""
echo "=================================="
echo "ИТОГОВЫЙ ОТЧЕТ"
echo "=================================="

# Подсчет критических проблем
CRITICAL_ISSUES=0

if [ ! -d node_modules/basic-ftp ]; then
    ((CRITICAL_ISSUES++))
    echo -e "${RED}✗ КРИТИЧНО:${NC} Пакет basic-ftp не установлен"
fi

if [ ! -d node_modules/@neondatabase/serverless ]; then
    ((CRITICAL_ISSUES++))
    echo -e "${RED}✗ КРИТИЧНО:${NC} Пакет @neondatabase/serverless не установлен"
fi

if [ "$PM2_STATUS" != "online" ]; then
    ((CRITICAL_ISSUES++))
    echo -e "${RED}✗ КРИТИЧНО:${NC} PM2 статус не 'online'"
fi

if [ "$API_RESPONSE" != '{"status":"ok"}' ]; then
    ((CRITICAL_ISSUES++))
    echo -e "${RED}✗ КРИТИЧНО:${NC} API не отвечает"
fi

if [ $CRITICAL_ISSUES -eq 0 ]; then
    echo -e "${GREEN}"
    echo "╔════════════════════════════════════════╗"
    echo "║  ✓ ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ УСПЕШНО!     ║"
    echo "║  Система FoodOrder работает корректно  ║"
    echo "╚════════════════════════════════════════╝"
    echo -e "${NC}"
else
    echo -e "${RED}"
    echo "╔════════════════════════════════════════╗"
    echo "║  ✗ ОБНАРУЖЕНО $CRITICAL_ISSUES КРИТИЧЕСКИХ ПРОБЛЕМ!  ║"
    echo "║  Требуется исправление                 ║"
    echo "╚════════════════════════════════════════╝"
    echo -e "${NC}"
    echo ""
    echo "РЕКОМЕНДУЕМЫЕ ДЕЙСТВИЯ:"
    echo "1. Выполните: cd /home/frodor/foodorder/"
    echo "2. Выполните: npm install"
    echo "3. Выполните: npm run build"
    echo "4. Выполните: pm2 restart foodorder"
    echo "5. Запустите этот скрипт снова для проверки"
fi

echo ""
echo "Дата проверки: $(date)"
echo "=================================="
