const API_URL = 'http://localhost:5000/api';

async function testServices() {
    try {
        console.log('--- Starting Services Test ---');

        // 1. Login as User
        console.log('\n1. Logging in as User (3650)...');
        const userLoginRes = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: '3650', password: '456789' })
        });

        if (!userLoginRes.ok) {
            const err = await userLoginRes.text();
            throw new Error(`User login failed: ${userLoginRes.status} ${err}`);
        }

        const userData = await userLoginRes.json();
        const userId = userData.user.id;
        console.log('User logged in. Token received.');

        // 2. Create Order
        console.log('\n2. Creating Order...');
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dateStr = tomorrow.toISOString().split('T')[0];

        const createOrderRes = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-user-id': userId.toString() // Mock auth header
            },
            body: JSON.stringify({
                userId: userId,
                mealType: 'lunch',
                pickupLocationId: 1,
                date: dateStr,
                menuLanguage: 'russian'
            })
        });

        if (createOrderRes.ok) {
            const orderData = await createOrderRes.json();
            console.log('Order created:', orderData);
        } else {
            const err = await createOrderRes.text();
            if (err.includes('уже создали заказ')) {
                console.log('Order already exists for this date (expected).');
            } else {
                throw new Error(`Create order failed: ${createOrderRes.status} ${err}`);
            }
        }

        // 3. Login as Admin
        console.log('\n3. Logging in as Admin...');
        const adminLoginRes = await fetch(`${API_URL}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'admin', password: 'admin123' })
        });

        if (!adminLoginRes.ok) {
            const err = await adminLoginRes.text();
            throw new Error(`Admin login failed: ${adminLoginRes.status} ${err}`);
        }

        const adminData = await adminLoginRes.json();
        const adminId = adminData.user.id;
        console.log('Admin logged in.');

        // 4. Get All Orders (Admin)
        console.log('\n4. Getting All Orders (Admin)...');
        const ordersRes = await fetch(`${API_URL}/admin/orders`, {
            headers: {
                'x-user-id': adminId.toString(),
                'x-user-role': 'admin'
            }
        });

        if (!ordersRes.ok) {
            const err = await ordersRes.text();
            throw new Error(`Get orders failed: ${ordersRes.status} ${err}`);
        }

        const orders = await ordersRes.json();
        console.log(`Retrieved ${orders.length} orders.`);
        const myOrder = orders.find(o => o.userId === userId && o.date === dateStr);
        if (myOrder) {
            console.log('Found created order in admin list.');
        } else {
            console.warn('WARNING: Created order not found in admin list!');
        }

        // 5. Generate Admin Summary Report
        console.log('\n5. Generating Admin Summary Report...');
        const summaryRes = await fetch(`${API_URL}/admin/reports/summary`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-user-id': adminId.toString(),
                'x-user-role': 'admin'
            },
            body: JSON.stringify({
                startDate: dateStr,
                endDate: dateStr
            })
        });

        if (!summaryRes.ok) {
            const err = await summaryRes.text();
            throw new Error(`Get summary failed: ${summaryRes.status} ${err}`);
        }

        const summary = await summaryRes.json();
        console.log('Summary Report:', summary);

        console.log('\n--- Test Completed Successfully ---');

    } catch (error) {
        console.error('\nTEST FAILED:', error.message);
    }
}

testServices();
