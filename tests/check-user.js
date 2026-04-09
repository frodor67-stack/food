import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
    connectionString: 'postgresql://foodorder_user:Byjvfhrf09@localhost:5432/foodorder'
});

async function checkUser() {
    try {
        const result = await pool.query(
            "SELECT username, password, role, employee_id FROM users WHERE username = 'ОООИСК-5522' LIMIT 1"
        );

        if (result.rows.length > 0) {
            const user = result.rows[0];
            console.log('✅ Пользователь найден:');
            console.log('   Username:', user.username);
            console.log('   Password:', user.password);
            console.log('   Role:', user.role);
            console.log('   Employee ID:', user.employee_id);
        } else {
            console.log('❌ Пользователь не найден');
        }

        await pool.end();
    } catch (error) {
        console.error('❌ Ошибка:', error.message);
        await pool.end();
    }
}

checkUser();
