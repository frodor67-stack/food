
import fetch from 'node-fetch';

const API_URL = 'http://localhost:5000/api';

async function testUserManagement() {
    console.log('🧪 Testing User Management (Admin)...');

    let adminToken = '';
    let adminId = 0;
    let createdUserId = 0;

    // 1. Login as SuperAdmin
    console.log('\n1️⃣ Logging in as SuperAdmin...');
    try {
        const response = await fetch(`${API_URL}/login`, { // SuperAdmin uses standard login or specific if needed, but let's use standard for now as per auth test
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_superadmin', password: '123456' })
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ SuperAdmin login successful');
            adminId = data.user.id;
        } else {
            throw new Error(`SuperAdmin login failed: ${data.message}`);
        }
    } catch (error) {
        console.error(`   ❌ Login error: ${error.message}`);
        process.exit(1);
    }

    const adminHeaders = {
        'Content-Type': 'application/json',
        'x-user-id': adminId.toString(),
        'x-user-role': 'superadmin'
    };

    // 2. Create New User
    console.log('\n2️⃣ Creating New User...');
    const newUser = {
        username: 'new_test_user_123',
        password: 'password123',
        role: 'user',
        fullName: 'New Test User',
        organizationId: null
    };

    try {
        const response = await fetch(`${API_URL}/superadmin/users`, {
            method: 'POST',
            headers: adminHeaders,
            body: JSON.stringify(newUser)
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ User created successfully');
            createdUserId = data.id;
        } else {
            throw new Error(`Create user failed: ${data.message || response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ Create user error: ${error.message}`);
    }

    // 3. List Users & Verify Created User
    console.log('\n3️⃣ Listing Users...');
    try {
        const response = await fetch(`${API_URL}/superadmin/users`, {
            headers: adminHeaders
        });

        const users = await response.json();
        if (response.ok) {
            console.log(`   ✅ Retrieved ${users.length} users`);
            const found = users.find(u => u.id === createdUserId);
            if (found) {
                console.log('   ✅ Created user found in list');
            } else {
                console.error('   ❌ Created user NOT found in list');
            }
        } else {
            throw new Error(`List users failed: ${response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ List users error: ${error.message}`);
    }

    // 4. Update User
    console.log('\n4️⃣ Updating User...');
    try {
        const updateData = {
            fullName: 'Updated Test User Name'
        };

        const response = await fetch(`${API_URL}/superadmin/users/${createdUserId}`, {
            method: 'PUT', // SuperAdmin uses PUT for update
            headers: adminHeaders,
            body: JSON.stringify(updateData)
        });

        const data = await response.json();
        if (response.ok && data.fullName === updateData.fullName) {
            console.log('   ✅ User updated successfully');
        } else {
            throw new Error(`Update user failed: ${data.message || response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ Update user error: ${error.message}`);
    }

    // 5. Delete User
    console.log('\n5️⃣ Deleting User...');
    try {
        const response = await fetch(`${API_URL}/superadmin/users/${createdUserId}`, {
            method: 'DELETE',
            headers: adminHeaders
        });

        if (response.ok) {
            console.log('   ✅ User deleted successfully');
        } else {
            const data = await response.json();
            throw new Error(`Delete user failed: ${data.message || response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ Delete user error: ${error.message}`);
    }

    // 6. Verify Deletion
    console.log('\n6️⃣ Verifying Deletion...');
    try {
        const response = await fetch(`${API_URL}/superadmin/users`, {
            headers: adminHeaders
        });

        const users = await response.json();
        const found = users.find(u => u.id === createdUserId);
        if (!found) {
            console.log('   ✅ User successfully removed from list');
        } else {
            console.error('   ❌ User still exists in list');
        }
    } catch (error) {
        console.error(`   ❌ Verify deletion error: ${error.message}`);
    }

    console.log('\n-----------------------------------');
    console.log('✅ USER MANAGEMENT TESTS COMPLETED');
}

testUserManagement();
