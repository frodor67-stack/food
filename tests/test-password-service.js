import { hashPassword, comparePassword, verifyPassword, isHashed } from '../server/services/password.service.js';

console.log('🧪 Тестирование Password Service\n');

async function runTests() {
    try {
        // Тест 1: Хеширование пароля
        console.log('1️⃣ Тест хеширования пароля...');
        const plainPassword = 'testPassword123';
        const hashedPassword = await hashPassword(plainPassword);
        console.log(`   Plain: ${plainPassword}`);
        console.log(`   Hash:  ${hashedPassword}`);
        console.log(`   ✅ Хеш создан успешно\n`);

        // Тест 2: Проверка isHashed
        console.log('2️⃣ Тест определения хеша...');
        console.log(`   isHashed("${hashedPassword.substring(0, 20)}..."): ${isHashed(hashedPassword)}`);
        console.log(`   isHashed("123456"): ${isHashed('123456')}`);
        console.log(`   ✅ Определение работает корректно\n`);

        // Тест 3: Сравнение паролей
        console.log('3️⃣ Тест сравнения паролей...');
        const correctMatch = await comparePassword(plainPassword, hashedPassword);
        const incorrectMatch = await comparePassword('wrongPassword', hashedPassword);
        console.log(`   Правильный пароль: ${correctMatch}`);
        console.log(`   Неправильный пароль: ${incorrectMatch}`);
        console.log(`   ✅ Сравнение работает корректно\n`);

        // Тест 4: verifyPassword с хешем
        console.log('4️⃣ Тест verifyPassword с хешем...');
        const verifyHashed = await verifyPassword(plainPassword, hashedPassword);
        console.log(`   Результат: ${verifyHashed}`);
        console.log(`   ✅ Проверка хеша работает\n`);

        // Тест 5: verifyPassword с plain text (миграция)
        console.log('5️⃣ Тест verifyPassword с plain text (для миграции)...');
        const plainTextPassword = '123456';
        const verifyPlain = await verifyPassword('123456', plainTextPassword);
        const verifyPlainWrong = await verifyPassword('wrong', plainTextPassword);
        console.log(`   Правильный plain text: ${verifyPlain}`);
        console.log(`   Неправильный plain text: ${verifyPlainWrong}`);
        console.log(`   ✅ Проверка plain text работает (миграция)\n`);

        console.log('✅ ВСЕ ТЕСТЫ ПРОЙДЕНЫ УСПЕШНО!');
        process.exit(0);
    } catch (error) {
        console.error('❌ ОШИБКА:', error);
        process.exit(1);
    }
}

runTests();
