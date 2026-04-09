import { userService } from '../server/services/user.service';
import { storage } from '../server/storage';

async function run() {
    try {
        console.log("Starting deletion test...");

        // 1. Create User A (no orders)
        console.log("Creating User A...");
        const userA = await userService.createUser({
            username: "test_user_a_" + Date.now(),
            password: "password",
            fullName: "Test User A",
            role: "user"
        });

        // 2. Create User B (with orders)
        console.log("Creating User B...");
        const userB = await userService.createUser({
            username: "test_user_b_" + Date.now(),
            password: "password",
            fullName: "Test User B",
            role: "user"
        });

        // Get an existing pickup location
        const locations = await storage.getAllPickupLocations();
        const pickupLoc = locations[0];

        if (!pickupLoc) {
            throw new Error("No pickup locations found to create an order.");
        }

        console.log("Creating order for User B...");
        await storage.createOrder({
            userId: userB.id,
            mealType: "lunch",
            pickupLocationId: pickupLoc.id,
            date: "2026-02-25"
        });

        // 3. Try to delete User A
        console.log("Testing deletion of User A (should succeed)...");
        await userService.deleteUser(userA.id);
        console.log("User A deleted successfully.");

        // 4. Try to delete User B
        console.log("Testing deletion of User B (should fail)...");
        let passed = false;
        try {
            await userService.deleteUser(userB.id);
            console.error("FAIL: User B was deleted but it should have failed!");
        } catch (error: any) {
            if (error.message.includes("история заказов")) {
                console.log("SUCCESS: Deletion of User B failed as expected:");
                console.log("Error message:", error.message);
                passed = true;
            } else {
                console.error("FAIL: Unexpected error:", error);
            }
        }

        console.log("Cleaning up User B...");
        await storage.deleteUserWithOrders(userB.id);

        if (passed) {
            console.log("All tests completed successfully!");
            process.exit(0);
        } else {
            console.log("Test failed!");
            process.exit(1);
        }

    } catch (err) {
        console.error("Test error:", err);
        process.exit(1);
    }
}
run();
