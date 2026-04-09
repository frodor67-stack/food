# Быстрый деплой на продакшен

## ⚡ Краткая версия

```bash
# 1. На локальной машине - проверка
npm run build
node tests/test-services.js

# 2. На сервере - деплой
pm2 stop foodorder
git pull origin main  # или rsync
npm install --production
npm run build
pm2 restart foodorder

# 3. Проверка
pm2 logs foodorder --lines 50
curl http://localhost:5000/api/health
```

## ✅ Важно

- **Обратная совместимость**: ✅ Все API endpoints остались прежними
- **База данных**: ✅ Миграции НЕ требуются
- **Конфигурация**: ✅ `.env` не меняется
- **Зависимости**: ✅ Уже установлены

## 🔄 Откат (если нужно)

```bash
pm2 stop foodorder
git reset --hard HEAD~1  # откат на предыдущий коммит
npm run build
pm2 restart foodorder
```

Подробная инструкция: [PRODUCTION_DEPLOY.md](./PRODUCTION_DEPLOY.md)
