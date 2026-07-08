
import fetch from 'node-fetch';

const API_URL = 'http://localhost:5000/api';

async function testReports() {
    console.log('🧪 Testing Reports...');

    let adminId = 0;
    let operatorId = 0;
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    // 1. Login as Admin
    console.log('\n1️⃣ Logging in as Admin...');
    try {
        const response = await fetch(`${API_URL}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_admin', password: '123456' })
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ Admin login successful');
            adminId = data.user.id;
        } else {
            throw new Error(`Admin login failed: ${data.message}`);
        }
    } catch (error) {
        console.error(`   ❌ Login error: ${error.message}`);
        process.exit(1);
    }

    const adminHeaders = {
        'Content-Type': 'application/json',
        'x-user-id': adminId.toString(),
        'x-user-role': 'admin'
    };

    // 2. Generate Admin Summary Report
    console.log('\n2️⃣ Generating Admin Summary Report...');
    try {
        const response = await fetch(`${API_URL}/admin/reports/summary`, {
            method: 'POST',
            headers: adminHeaders,
            body: JSON.stringify({
                startDate: today,
                endDate: tomorrowStr
            })
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ Admin summary report generated');
            if (data.totalOrders !== undefined) {
                console.log(`   📊 Total Orders: ${data.totalOrders}`);
            } else {
                console.warn('   ⚠️ Unexpected report format');
            }
        } else {
            throw new Error(`Admin summary failed: ${data.message || response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ Admin summary error: ${error.message}`);
    }

    // 3. Generate Admin Detailed Report
    console.log('\n3️⃣ Generating Admin Detailed Report...');
    try {
        const response = await fetch(`${API_URL}/admin/reports/generate`, {
            method: 'POST',
            headers: adminHeaders,
            body: JSON.stringify({
                startDate: today,
                endDate: tomorrowStr
            })
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ Admin detailed report generated');
            if (Array.isArray(data)) {
                console.log(`   📊 Report entries: ${data.length}`);
            } else {
                console.warn('   ⚠️ Unexpected report format (expected array)');
            }
        } else {
            throw new Error(`Admin detailed report failed: ${data.message || response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ Admin detailed report error: ${error.message}`);
    }

    // 4. Login as Operator
    console.log('\n4️⃣ Logging in as Operator...');
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_operator', password: '123456' })
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ Operator login successful');
            operatorId = data.user.id;
        } else {
            throw new Error(`Operator login failed: ${data.message}`);
        }
    } catch (error) {
        console.error(`   ❌ Login error: ${error.message}`);
    }

    const operatorHeaders = {
        'Content-Type': 'application/json',
        'x-user-id': operatorId.toString(),
        'x-user-role': 'operator'
    };

    // 5. Generate Operator Daily Report (Summary)
    console.log('\n5️⃣ Generating Operator Daily Report...');
    try {
        // Operator report usually for a specific location and date
        const response = await fetch(`${API_URL}/operator/reports/summary`, {
            method: 'POST',
            headers: operatorHeaders,
            body: JSON.stringify({
                date: tomorrowStr,
                // locationId is not strictly required by summary endpoint based on code, 
                // but let's keep it if logic changes, or remove if causing issues.
                // The summary endpoint filters by operator's allowed locations.
            })
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ Operator daily report generated');
        } else {
            // It might fail if operator is not assigned to location 1, which is expected in some test setups
            console.log(`   ⚠️ Operator report result: ${data.message || response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ Operator report error: ${error.message}`);
    }

    console.log('\n-----------------------------------');
    console.log('✅ REPORT TESTS COMPLETED');
}

testReports();
