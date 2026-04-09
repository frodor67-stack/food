import pkg from 'pg';
const { Pool } = pkg;

const DATABASE_URL = 'postgresql://foodorder_user:Byjvfhrf09@localhost:5432/foodorder';

console.log('Попытка подключения к базе данных...');
console.log('URL:', DATABASE_URL);

const pool = new Pool({ connectionString: DATABASE_URL });

try {
    const result = await pool.query('SELECT NOW() as current_time, version() as pg_version');
    console.log('\n✓ Подключение успешно!');
    console.log('Текущее время:', result.rows[0].current_time);
    console.log('Версия PostgreSQL:', result.rows[0].pg_version);

    // Проверяем существующие таблицы
    const tables = await pool.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public'
    ORDER BY table_name
  `);

    console.log('\nТаблицы в базе данных:');
    if (tables.rows.length === 0) {
        console.log('  (таблицы отсутствуют - требуется миграция)');
    } else {
        tables.rows.forEach(row => {
            console.log('  -', row.table_name);
        });
    }

    await pool.end();
    process.exit(0);
} catch (error) {
    console.error('\n✗ Ошибка подключения:', error.message);
    console.error('\nДетали ошибки:', error);
    await pool.end();
    process.exit(1);
}
