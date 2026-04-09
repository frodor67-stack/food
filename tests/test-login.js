import fetch from 'node-fetch';

const API_URL = 'http://localhost:5000';

console.log('🧪 Тестирование /api/login с хешированием паролей\n');

async function testLogin() {
    try {
        // Тест 1: Попытка входа с существующим пользователем (plain text пароль в БД)
        console.log('1️⃣ Тест входа с plain text паролем (миграция)...');
        const response1 = await fetch(`${API_URL}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: '3650',
                password: '456789'
            })
        });

        const data1 = await response1.json();
        console.log(`   Статус: ${response1.status}`);
        console.log(`   Ответ:`, data1);

        if (response1.ok) {
            console.log(`   ✅ Вход успешен! Пароль должен был мигрировать в хеш\n`);

            // Тест 2: Повторный вход с тем же паролем (теперь должен быть хеш в БД)
            console.log('2️⃣ Тест повторного входа (пароль уже хеширован)...');
            const response2 = await fetch(`${API_URL}/api/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: '3650',
                    password: '456789'
                })
            });

            const data2 = await response2.json();
            console.log(`   Статус: ${response2.status}`);
            console.log(`   Ответ:`, data2);

            if (response2.ok) {
                console.log(`   ✅ Повторный вход успешен! Хеш работает\n`);
            } else {
                console.log(`   ❌ Ошибка повторного входа\n`);
            }
        } else {
            console.log(`   ❌ Ошибка входа: ${data1.message}\n`);
        }

        // Тест 3: Вход с неправильным паролем
        console.log('3️⃣ Тест входа с неправильным паролем...');
        const response3 = await fetch(`${API_URL}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: '3650',
                password: 'wrongpassword'
            })
        });

        const data3 = await response3.json();
        console.log(`   Статус: ${response3.status}`);
        console.log(`   Ответ:`, data3);

        if (response3.status === 401) {
            console.log(`   ✅ Правильно отклонен неверный пароль\n`);
        } else {
            console.log(`   ❌ Неожиданный результат\n`);
        }

        console.log('✅ ТЕСТИРОВАНИЕ ЗАВЕРШЕНО');

    } catch (error) {
        console.error('❌ ОШИБКА:', error.message);
    }
}

testLogin();
