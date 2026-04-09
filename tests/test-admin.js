
import fetch from 'node-fetch';

const API_URL = 'http://localhost:5000/api';

async function testAdmin() {
    console.log('🧪 Testing Admin Functions (Organizations & Locations)...');

    let superAdminId = 0;
    let orgId = 0;
    let locId = 0;
    let pickupId = 0;

    // 1. Login as SuperAdmin
    console.log('\n1️⃣ Logging in as SuperAdmin...');
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_superadmin', password: '123456' })
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ SuperAdmin login successful');
            superAdminId = data.user.id;
        } else {
            throw new Error(`SuperAdmin login failed: ${data.message}`);
        }
    } catch (error) {
        console.error(`   ❌ Login error: ${error.message}`);
        process.exit(1);
    }

    const adminHeaders = {
        'Content-Type': 'application/json',
        'x-user-id': superAdminId.toString(),
        'x-user-role': 'superadmin'
    };

    // ============================================================================
    // ORGANIZATIONS
    // ============================================================================
    console.log('\n--- Organizations ---');

    // Create Organization
    console.log('2️⃣ Creating Organization...');
    try {
        const orgData = {
            name: 'Test Organization',
            code: 'TEST_ORG_001'
        };

        const response = await fetch(`${API_URL}/organizations`, {
            method: 'POST',
            headers: adminHeaders,
            body: JSON.stringify(orgData)
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ Organization created successfully');
            orgId = data.id;
        } else {
            throw new Error(`Create org failed: ${data.message || response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ Create org error: ${error.message}`);
    }

    // Update Organization
    console.log('3️⃣ Updating Organization...');
    if (orgId) {
        try {
            const updateData = {
                name: 'Updated Test Organization',
                code: 'TEST_ORG_UPDATED'
            };

            const response = await fetch(`${API_URL}/organizations/${orgId}`, {
                method: 'PUT',
                headers: adminHeaders,
                body: JSON.stringify(updateData)
            });

            const data = await response.json();
            if (response.ok && data.name === updateData.name) {
                console.log('   ✅ Organization updated successfully');
            } else {
                throw new Error(`Update org failed: ${data.message || response.statusText}`);
            }
        } catch (error) {
            console.error(`   ❌ Update org error: ${error.message}`);
        }
    }

    // ============================================================================
    // LOCATIONS
    // ============================================================================
    console.log('\n--- Locations ---');

    // Create Location
    console.log('4️⃣ Creating Location...');
    try {
        const locData = {
            name: 'Test Location',
            address: '123 Test St'
        };

        const response = await fetch(`${API_URL}/locations`, {
            method: 'POST',
            headers: adminHeaders,
            body: JSON.stringify(locData)
        });

        const data = await response.json();
        if (response.ok) {
            console.log('   ✅ Location created successfully');
            locId = data.id;
        } else {
            throw new Error(`Create location failed: ${data.message || response.statusText}`);
        }
    } catch (error) {
        console.error(`   ❌ Create location error: ${error.message}`);
    }

    // Create Pickup Location
    console.log('5️⃣ Creating Pickup Location...');
    if (locId) {
        try {
            const pickupData = {
                name: 'Test Pickup Point',
                locationId: locId,
                active: true
            };

            const response = await fetch(`${API_URL}/pickup-locations`, {
                method: 'POST',
                headers: adminHeaders,
                body: JSON.stringify(pickupData)
            });

            const data = await response.json();
            if (response.ok) {
                console.log('   ✅ Pickup location created successfully');
                pickupId = data.id;
            } else {
                throw new Error(`Create pickup location failed: ${data.message || response.statusText}`);
            }
        } catch (error) {
            console.error(`   ❌ Create pickup location error: ${error.message}`);
        }
    }

    // ============================================================================
    // CLEANUP
    // ============================================================================
    console.log('\n--- Cleanup ---');

    // Delete Pickup Location
    if (pickupId) {
        try {
            const response = await fetch(`${API_URL}/pickup-locations/${pickupId}`, {
                method: 'DELETE',
                headers: adminHeaders
            });
            if (response.ok) console.log('   ✅ Pickup location deleted');
            else console.error('   ❌ Failed to delete pickup location');
        } catch (e) { console.error(e.message); }
    }

    // Delete Location
    if (locId) {
        try {
            const response = await fetch(`${API_URL}/locations/${locId}`, {
                method: 'DELETE',
                headers: adminHeaders
            });
            if (response.ok) console.log('   ✅ Location deleted');
            else console.error('   ❌ Failed to delete location');
        } catch (e) { console.error(e.message); }
    }

    // Delete Organization
    if (orgId) {
        try {
            const response = await fetch(`${API_URL}/organizations/${orgId}`, {
                method: 'DELETE',
                headers: adminHeaders
            });
            if (response.ok) console.log('   ✅ Organization deleted');
            else console.error('   ❌ Failed to delete organization');
        } catch (e) { console.error(e.message); }
    }

    console.log('\n-----------------------------------');
    console.log('✅ ADMIN TESTS COMPLETED');
}

testAdmin();
