# Tests

Каталог с тестовыми скриптами для проверки функциональности приложения.

## Тесты сервисов

- `test-services.js` - Комплексный тест интеграции сервисов (логин, заказы, отчеты)
- `test-login.js` - Тест аутентификации и миграции паролей
- `test-password-service.js` - Тест сервиса хеширования паролей

## Утилиты для БД

- `test-db-connection.js` - Проверка подключения к базе данных
- `check-user.js` - Проверка существования конкретного пользователя
- `list-users.js` - Вывод списка пользователей

## FTP синхронизация

- `test-ftp-sync.js` - Тест FTP синхронизации сотрудников

## Запуск тестов

```bash
# Комплексный тест сервисов
node tests/test-services.js

# Тест аутентификации
node tests/test-login.js

# Тест password service
node tests/test-password-service.js

# Проверка БД
node tests/test-db-connection.js

# Тест FTP синхронизации
node tests/test-ftp-sync.js
```

## Требования

- Сервер должен быть запущен (`npm run dev`)
- База данных должна быть доступна
- Для FTP теста: настройки FTP должны быть сохранены в БД
