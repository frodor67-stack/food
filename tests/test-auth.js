
import fetch from 'node-fetch';

const API_URL = 'http://localhost:5000/api';

async function testAuth() {
    console.log('🧪 Testing Authentication...');

    const users = [
        { role: 'User', username: 'test_user', password: '123456' },
        { role: 'Admin', username: 'test_admin', password: '123456' },
        { role: 'SuperAdmin', username: 'test_superadmin', password: '123456' },
        { role: 'Operator', username: 'test_operator', password: '123456' }
    ];

    let allPassed = true;

    // 1. Test Valid Logins
    console.log('\n1️⃣ Testing Valid Logins:');
    for (const user of users) {
        try {
            // Admin must use specific endpoint
            const endpoint = user.role === 'Admin' ? '/admin/login' : '/login';

            const response = await fetch(`${API_URL}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user.username, password: user.password })
            });

            const data = await response.json();

            if (response.ok && data.user && data.user.role === user.role.toLowerCase()) {
                console.log(`   ✅ ${user.role} login successful`);
            } else {
                console.log(`   ❌ ${user.role} login failed: ${data.message || response.statusText}`);
                allPassed = false;
            }
        } catch (error) {
            console.log(`   ❌ ${user.role} login error: ${error.message}`);
            allPassed = false;
        }
    }

    // 2. Test Invalid Password
    console.log('\n2️⃣ Testing Invalid Password:');
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_user', password: 'wrongpassword' })
        });

        if (response.status === 401) {
            console.log('   ✅ Invalid password correctly rejected (401)');
        } else {
            console.log(`   ❌ Invalid password failed: Expected 401, got ${response.status}`);
            allPassed = false;
        }
    } catch (error) {
        console.log(`   ❌ Invalid password error: ${error.message}`);
        allPassed = false;
    }

    // 3. Test Non-existent User
    console.log('\n3️⃣ Testing Non-existent User:');
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'non_existent_user', password: '123456' })
        });

        if (response.status === 401) {
            console.log('   ✅ Non-existent user correctly rejected (401)');
        } else {
            console.log(`   ❌ Non-existent user failed: Expected 401, got ${response.status}`);
            allPassed = false;
        }
    } catch (error) {
        console.log(`   ❌ Non-existent user error: ${error.message}`);
        allPassed = false;
    }

    // 4. Test Admin Login Endpoint (Specific for Admin/SuperAdmin)
    console.log('\n4️⃣ Testing Admin Specific Login Endpoint (/api/admin/login):');
    try {
        const response = await fetch(`${API_URL}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_admin', password: '123456' })
        });

        const data = await response.json();
        if (response.ok && data.user.role === 'admin') {
            console.log('   ✅ Admin login via /api/admin/login successful');
        } else {
            console.log(`   ❌ Admin login via /api/admin/login failed`);
            allPassed = false;
        }
    } catch (error) {
        console.log(`   ❌ Admin login error: ${error.message}`);
        allPassed = false;
    }

    console.log('\n-----------------------------------');
    if (allPassed) {
        console.log('✅ AUTHENTICATION TESTS PASSED');
    } else {
        console.log('❌ AUTHENTICATION TESTS FAILED');
        process.exit(1);
    }
}

testAuth();
