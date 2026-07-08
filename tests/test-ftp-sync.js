const API_URL = 'http://localhost:5000/api';

console.log('🧪 Тестирование FTP синхронизации\n');

async function testFtpSync() {
    try {
        // Проверка, что сервер запущен
        console.log('0️⃣ Проверка доступности сервера...');
        try {
            const healthCheck = await fetch(`${API_URL.replace('/api', '')}/api/health`);
            if (!healthCheck.ok) {
                throw new Error('Server not responding');
            }
            console.log('✅ Сервер доступен\n');
        } catch (error) {
            console.log('❌ Сервер не запущен!');
            console.log('💡 Запустите сервер командой: npm run dev\n');
            process.exit(1);
        }

        // Логин как суперадмин
        console.log('1️⃣ Авторизация как СуперАдмин...');
        const loginRes = await fetch(`${API_URL}/superadmin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'superadmin', password: 'Byjvfhrf09' })
        });

        if (!loginRes.ok) {
            const error = await loginRes.text();
            console.log('❌ Ошибка авторизации:', error);
            console.log('💡 Проверьте логин/пароль суперадмина\n');
            process.exit(1);
        }

        const loginData = await loginRes.json();
        const superadminId = loginData.user.id;
        console.log('✅ Авторизация успешна\n');

        // Получить настройки FTP
        console.log('2️⃣ Получение настроек FTP...');
        const settingsRes = await fetch(`${API_URL}/superadmin/ftp-settings`, {
            headers: {
                'x-user-id': superadminId.toString(),
                'x-user-role': 'superadmin'
            }
        });

        if (!settingsRes.ok) {
            console.log('❌ Ошибка получения настроек');
            process.exit(1);
        }

        const settings = await settingsRes.json();

        if (!settings || !settings.host) {
            console.log('❌ FTP настройки не найдены в БД');
            console.log('\n💡 Создайте настройки через интерфейс СуперАдмина:');
            console.log('   1. Откройте http://localhost:5000');
            console.log('   2. Войдите как СуперАдмин');
            console.log('   3. Перейдите в раздел FTP настроек');
            console.log('   4. Заполните данные FTP сервера\n');
            process.exit(1);
        }

        console.log('✅ Настройки найдены:');
        console.log(`   Host: ${settings.host}:${settings.port}`);
        console.log(`   User: ${settings.username}`);
        console.log(`   Path: ${settings.remotePath || '/'}`);
        console.log(`   Schedule: ${settings.syncSchedule || 'manual'}\n`);

        // Тест подключения
        console.log('3️⃣ Тестирование подключения к FTP...');
        const testRes = await fetch(`${API_URL}/superadmin/ftp-test`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-user-id': superadminId.toString(),
                'x-user-role': 'superadmin'
            },
            body: JSON.stringify({
                host: settings.host,
                port: settings.port,
                username: settings.username,
                password: settings.password,
                path: settings.remotePath || '/'
            })
        });

        if (!testRes.ok) {
            const error = await testRes.json();
            console.log('❌ Ошибка подключения:', error.message);
            console.log('\n💡 Проверьте:');
            console.log('   • FTP сервер доступен');
            console.log('   • Правильные host, port, username, password');
            console.log('   • Нет блокировки файрволом\n');
            process.exit(1);
        }

        const testData = await testRes.json();
        console.log('✅ Подключение успешно:', testData.message);
        if (testData.filesFound && testData.filesFound.length > 0) {
            console.log(`   Найдено файлов: ${testData.filesFound.length}`);
            testData.filesFound.slice(0, 5).forEach(file => {
                console.log(`   • ${file}`);
            });
            if (testData.filesFound.length > 5) {
                console.log(`   ... и еще ${testData.filesFound.length - 5} файлов`);
            }
        }
        console.log();

        // Запустить синхронизацию
        console.log('4️⃣ Запуск синхронизации...');
        console.log('   (это может занять некоторое время)\n');

        const syncRes = await fetch(`${API_URL}/superadmin/ftp-sync-now`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-user-id': superadminId.toString(),
                'x-user-role': 'superadmin'
            }
        });

        if (!syncRes.ok) {
            const error = await syncRes.json();
            console.log('❌ Ошибка синхронизации:', error.message);
            process.exit(1);
        }

        const syncData = await syncRes.json();

        // Результаты
        console.log('📊 Результаты синхронизации:');
        console.log(`   Обработано файлов: ${syncData.filesProcessed || 0}`);
        console.log(`   Добавлено сотрудников: ${syncData.employeesAdded || 0}`);
        console.log(`   Обновлено сотрудников: ${syncData.employeesUpdated || 0}`);
        console.log(`   Создано организаций: ${syncData.organizationsCreated || 0}`);

        if (syncData.errors && syncData.errors.length > 0) {
            console.log(`   ⚠️  Ошибок: ${syncData.errors.length}`);
            console.log('\nОшибки:');
            syncData.errors.slice(0, 3).forEach((error, index) => {
                console.log(`   ${index + 1}. ${error.message}`);
            });
            if (syncData.errors.length > 3) {
                console.log(`   ... и еще ${syncData.errors.length - 3} ошибок`);
            }
        } else {
            console.log('   ✅ Ошибок нет');
        }

        console.log('\n✅ ТЕСТИРОВАНИЕ ЗАВЕРШЕНО');
        process.exit(0);

    } catch (error) {
        console.error('\n❌ КРИТИЧЕСКАЯ ОШИБКА:', error.message);
        process.exit(1);
    }
}

testFtpSync();
