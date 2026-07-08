import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
    connectionString: 'postgresql://foodorder_user:Byjvfhrf09@localhost:5432/foodorder'
});

async function listUsers() {
    try {
        const result = await pool.query(
            "SELECT id, username, role, employee_id FROM users ORDER BY id LIMIT 10"
        );

        console.log(`Найдено пользователей: ${result.rows.length}\n`);

        if (result.rows.length > 0) {
            result.rows.forEach(user => {
                console.log(`ID: ${user.id}, Username: ${user.username}, Role: ${user.role}, Employee ID: ${user.employee_id}`);
            });
        } else {
            console.log('❌ Пользователи не найдены. Нужно инициализировать БД.');
        }

        await pool.end();
    } catch (error) {
        console.error('❌ Ошибка:', error.message);
        await pool.end();
    }
}

listUsers();
