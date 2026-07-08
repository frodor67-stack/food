# Деплой рефакторинга на продакшен

## ✅ Что изменилось

### Архитектура
- **Было**: Монолитный `routes.ts` (4214 строк)
- **Стало**: Модульная архитектура (11 файлов routes + 5 сервисов)

### Изменения в коде
✅ **Обратная совместимость**: Все API endpoints остались прежними
✅ **База данных**: Изменений НЕТ, миграции не требуются
✅ **Зависимости**: Все уже установлены (bcrypt, zod)
✅ **Конфигурация**: `.env` файл остается прежним

## 🚀 Процесс деплоя

### 1. Подготовка на локальной машине

```bash
# Убедитесь, что все работает локально
npm run dev

# Запустите тесты
node tests/test-services.js

# Создайте production build
npm run build
```

### 2. Деплой на сервер

```bash
# На сервере: остановите PM2
pm2 stop foodorder

# Сделайте бэкап (на всякий случай)
cp -r /path/to/foodorder /path/to/foodorder_backup_$(date +%Y%m%d)

# Загрузите новый код (git pull или rsync)
git pull origin main
# ИЛИ
rsync -avz --exclude 'node_modules' ./ user@server:/path/to/foodorder/

# На сервере: установите зависимости (если нужно)
npm install --production

# Пересоберите проект
npm run build

# Запустите через PM2
pm2 start ecosystem.config.cjs
# ИЛИ если уже запущено
pm2 restart foodorder

# Проверьте статус
pm2 status
pm2 logs foodorder --lines 50
```

### 3. Проверка работоспособности

```bash
# Проверьте, что сервер отвечает
curl http://localhost:5000/api/health

# Проверьте логи
pm2 logs foodorder --lines 100

# Мониторинг
pm2 monit
```

## 🔧 PM2 команды

```bash
# Запуск
pm2 start ecosystem.config.cjs

# Остановка
pm2 stop foodorder

# Перезапуск
pm2 restart foodorder

# Перезагрузка без даунтайма
pm2 reload foodorder

# Логи
pm2 logs foodorder
pm2 logs foodorder --lines 200

# Статус
pm2 status
pm2 info foodorder

# Мониторинг
pm2 monit

# Сохранить конфигурацию для автозапуска
pm2 save
pm2 startup
```

## ⚠️ Важные моменты

### 1. Структура файлов
Убедитесь, что на сервере есть:
- `dist/index.js` (после `npm run build`)
- `server/` директория с новой структурой
- `.env` файл с правильными настройками

### 2. Переменные окружения
Проверьте `.env` на сервере:
```env
DATABASE_URL=postgresql://...
PORT=5000
NODE_ENV=production
```

### 3. Права доступа
```bash
# Убедитесь, что PM2 может писать логи
mkdir -p logs
chmod 755 logs
```

### 4. Логи
PM2 будет писать логи в:
- `./logs/pm2-error.log` - ошибки
- `./logs/pm2-out.log` - обычный вывод

## 🐛 Откат (если что-то пошло не так)

```bash
# Остановите новую версию
pm2 stop foodorder

# Восстановите бэкап
rm -rf /path/to/foodorder
mv /path/to/foodorder_backup_YYYYMMDD /path/to/foodorder

# Запустите старую версию
cd /path/to/foodorder
pm2 start ecosystem.config.cjs
```

## ✅ Чеклист деплоя

- [ ] Локальные тесты прошли успешно
- [ ] Создан бэкап текущей версии
- [ ] Код загружен на сервер
- [ ] `npm install` выполнен
- [ ] `npm run build` выполнен успешно
- [ ] PM2 перезапущен
- [ ] Логи проверены (нет ошибок)
- [ ] API endpoints отвечают корректно
- [ ] Мониторинг показывает стабильную работу

## 📞 Поддержка

Если возникли проблемы:
1. Проверьте логи: `pm2 logs foodorder --lines 200`
2. Проверьте статус: `pm2 status`
3. Проверьте процессы: `pm2 info foodorder`
4. При необходимости - откатитесь на бэкап
