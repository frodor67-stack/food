import pg from 'pg';
import bcrypt from 'bcrypt';

const { Client } = pg;
const API_URL = 'https://localhost:5000/api';

// Disable SSL verification for local development tests
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

async function main() {
    if (!process.env.DATABASE_URL) {
        console.error("❌ DATABASE_URL is not set");
        process.exit(1);
    }

    const client = new Client({
        connectionString: process.env.DATABASE_URL,
    });

    try {
        await client.connect();
        console.log("Connected to database");

        // 1. Setup/Reset User
        console.log('\n1️⃣ Setting up test_admin user...');
        const hashedPassword = await bcrypt.hash('123456', 10);

        // Upsert user: role=admin, permissions=['orders', 'reports'] (NO 'users', NO 'organizations')
        const upsertQuery = `
            INSERT INTO users (username, password, role, admin_permissions, full_name)
            VALUES ($1, $2, 'admin', $3, 'Test Admin')
            ON CONFLICT (username) 
            DO UPDATE SET 
                password = $2, 
                role = 'admin', 
                admin_permissions = $3
            RETURNING id;
        `;

        // Explicitly casting permissions to text[] to match schema
        const permissions = ['orders', 'reports'];
        const res = await client.query(upsertQuery, ['test_admin', hashedPassword, permissions]);
        const userId = res.rows[0].id;
        console.log(`   ✅ User test_admin (ID: ${userId}) ready with permissions: [${permissions.join(', ')}]`);

        // 2. Login
        console.log('\n2️⃣ Logging in...');
        const loginRes = await fetch(`${API_URL}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_admin', password: '123456' })
        });

        if (!loginRes.ok) {
            const err = await loginRes.text();
            throw new Error(`Login failed: ${loginRes.status} ${err}`);
        }

        const loginData = await loginRes.json();
        console.log('   ✅ Login successful');
        console.log('   ℹ️  User permissions from login:', loginData.user.adminPermissions);

        if (!loginData.user.adminPermissions || loginData.user.adminPermissions.length === 0) {
            console.warn('   ⚠️  WARNING: adminPermissions missing or empty in login response!');
        }

        // We'll use the user ID and role headers usually used by the frontend for simple verification if cookies aren't strictly enforced for API tests 
        // OR we just rely on the fact that for now our API might be checking session or just role. 
        // Based on previous tests, it seems we might need to rely on session cookies or just basic auth if enabled.
        // However, `tests/test-orders.js` used mocked headers `x-user-id` and `x-user-role`. 
        // Let's check if the server middleware respects these headers for testing or if we need real session cookies.
        // Assuming we need to pass headers like in `test-orders.js` if the server is in dev mode/testing mode or if that's how it's built.

        // Let's grab the cookie just in case
        const cookie = loginRes.headers.get('set-cookie');

        const headers = {
            'Content-Type': 'application/json',
            'x-user-id': userId.toString(),
            'x-user-role': 'admin', // The server trusts this in some contexts or we need actual session.
            ...(cookie ? { 'Cookie': cookie } : {})
        };

        // 3. Verify Allowed Access
        console.log('\n3️⃣ Verifying ALLOWED Access (Orders)...');
        const ordersRes = await fetch(`${API_URL}/admin/orders?date=${new Date().toISOString().split('T')[0]}`, {
            headers
        });

        if (ordersRes.status === 200) {
            console.log('   ✅ Access to /admin/orders ALLOWED (Expected)');
        } else {
            console.error(`   ❌ Access to /admin/orders DENIED (Unexpected). Status: ${ordersRes.status}`);
        }

        // 4. Verify Denied Access (Users)
        console.log('\n4️⃣ Verifying DENIED Access (Users)...');
        // Calls the protected /api/users endpoint which requires 'users' permission
        const usersRes = await fetch(`${API_URL}/users`, {
            headers
        });

        if (usersRes.status === 403 || usersRes.status === 401) {
            console.log(`   ✅ Access to /api/users DENIED (Expected). Status: ${usersRes.status}`);
        } else if (usersRes.status === 200) {
            // Check content type to distinguish API response from SPA HTML
            const contentType = usersRes.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                console.warn(`   ⚠️ Access to /api/users ALLOWED (Security Fail). Status: ${usersRes.status}`);
            } else {
                console.warn(`   ⚠️ Access to /api/users ALLOWED (Likely SPA Fallback - Check endpoint URL). Status: ${usersRes.status}`);
            }
        } else {
            console.log(`   ℹ️ Access result: ${usersRes.status}`);
        }

    } catch (err) {
        console.error("❌ Test failed:", err);
    } finally {
        await client.end();
    }
}

main();
