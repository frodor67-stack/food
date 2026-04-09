
import fetch from 'node-fetch';

const API_URL = 'http://localhost:5000/api';

async function testOrders() {
    console.log('🧪 Testing Order Management...');

    let userId = 0;
    let adminId = 0;
    let orderId = 0;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];

    // 1. Login as User
    console.log('\n1️⃣ Logging in as User...');
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_user', password: '123456' })
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ User login successful');
            userId = data.user.id;
        } else {
            throw new Error(`User login failed: ${data.message}`);
        }
    } catch (error) {
        console.error(`   ❌ Login error: ${error.message}`);
        process.exit(1);
    }

    const userHeaders = {
        'Content-Type': 'application/json',
        'x-user-id': userId.toString(),
        'x-user-role': 'user'
    };

    // 2. Create Order
    console.log('\n2️⃣ Creating Order...');
    try {
        const orderData = {
            userId: userId,
            mealType: 'lunch',
            pickupLocationId: 1, // Assuming location 1 exists (default)
            date: dateStr,
            menuLanguage: 'russian'
        };

        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: userHeaders,
            body: JSON.stringify(orderData)
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ Order created successfully');
            orderId = data.orderId; // Correct property name from API
        } else {
            if (data.message && data.message.includes('уже создали заказ')) {
                console.log('   ⚠️ Order already exists for this date (skipping create)');
                // Try to fetch existing order to get ID
                // Correct endpoint: /api/orders/:userId
                const ordersRes = await fetch(`${API_URL}/orders/${userId}`, { headers: userHeaders });
                const orders = await ordersRes.json();

                // Filter client-side since API doesn't support date filter
                const existing = orders.find(o => o.date === dateStr);
                if (existing) {
                    orderId = existing.id;
                    console.log(`   ✅ Found existing order ID: ${orderId}`);
                } else {
                    console.warn('   ⚠️ Could not find existing order in list');
                }
            } else {
                throw new Error(`Create order failed: ${data.message || response.statusText}`);
            }
        }
    } catch (error) {
        console.error(`   ❌ Create order error: ${error.message}`);
    }

    // 3. Login as Admin
    console.log('\n3️⃣ Logging in as Admin...');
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

    // 4. Admin View Orders
    console.log('\n4️⃣ Admin Viewing Orders...');
    try {
        const response = await fetch(`${API_URL}/admin/orders?date=${dateStr}`, {
            headers: adminHeaders
        });

        const orders = await response.json();
        if (response.ok) {
            console.log(`   ✅ Retrieved ${orders.length} orders`);
            const found = orders.find(o => o.id === orderId);
            if (found) {
                console.log('   ✅ Created order found in admin list');
            } else {
                console.error(`   ❌ Created order ${orderId} NOT found in admin list`);
            }
        } else {
            throw new Error(`Admin view orders failed: ${response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ Admin view orders error: ${error.message}`);
    }

    // 5. Admin Update Order Status
    console.log('\n5️⃣ Admin Updating Order Status...');
    if (orderId) {
        try {
            const updateData = {
                status: 'confirmed'
            };

            const response = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
                method: 'PUT', // Admin uses PUT for status update
                headers: adminHeaders,
                body: JSON.stringify(updateData)
            });

            const data = await response.json();
            if (response.ok && data.status === 'confirmed') {
                console.log('   ✅ Order status updated to confirmed');
            } else {
                throw new Error(`Update status failed: ${data.message || response.statusText}`);
            }
        } catch (error) {
            console.error(`   ❌ Update status error: ${error.message}`);
        }
    } else {
        console.log('   ⚠️ Skipping update status (no order ID)');
    }

    // 6. User View Updated Order
    console.log('\n6️⃣ User Viewing Updated Order...');
    try {
        // Correct endpoint: /api/orders/:userId
        const response = await fetch(`${API_URL}/orders/${userId}`, {
            headers: userHeaders
        });

        const orders = await response.json();
        if (response.ok) {
            const myOrder = orders.find(o => o.id === orderId);
            if (myOrder && myOrder.status === 'confirmed') {
                console.log('   ✅ User sees updated status: confirmed');
            } else {
                console.error(`   ❌ User sees incorrect status: ${myOrder ? myOrder.status : 'Order not found'}`);
            }
        } else {
            throw new Error(`User view orders failed: ${response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ User view orders error: ${error.message}`);
    }

    console.log('\n-----------------------------------');
    console.log('✅ ORDER TESTS COMPLETED');
}

testOrders();
