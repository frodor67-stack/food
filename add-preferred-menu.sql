-- Добавление столбца preferred_menu в таблицу users
ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_menu TEXT DEFAULT 'russian';
