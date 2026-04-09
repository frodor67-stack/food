import pkg from 'pg';
const { Pool } = pkg;

const DATABASE_URL = 'postgresql://foodorder_user:Byjvfhrf09@localhost:5432/foodorder';

console.log('Добавление столбца preferred_menu в таблицу users...');

const pool = new Pool({ connectionString: DATABASE_URL });

try {
    await pool.query(`
    ALTER TABLE users 
    ADD COLUMN IF NOT EXISTS preferred_menu TEXT DEFAULT 'russian'
  `);

    console.log('✓ Столбец preferred_menu успешно добавлен!');

    // Проверяем результат
    const result = await pool.query(`
    SELECT column_name, data_type, column_default
    FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'preferred_menu'
  `);

    if (result.rows.length > 0) {
        console.log('✓ Подтверждение:', result.rows[0]);
    }

    await pool.end();
    process.exit(0);
} catch (error) {
    console.error('✗ Ошибка:', error.message);
    await pool.end();
    process.exit(1);
}
