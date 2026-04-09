import { db } from "../server/db.js";
import { users, orders } from "../shared/schema.js";
import { eq, and } from "drizzle-orm";

async function checkOrders() {
    const employeeId = "3650";
    const [user] = await db.select().from(users).where(eq(users.username, employeeId)).limit(1);

    if (!user) {
        console.log("User not found");
        process.exit(1);
    }

    console.log(`User: ${user.fullName} (ID: ${user.id})`);

    const userOrders = await db.select().from(orders).where(eq(orders.userId, user.id));
    console.log(`Total orders: ${userOrders.length}`);
    userOrders.forEach(o => {
        console.log(`- ID: ${o.id}, Date: ${o.date}, Location: ${o.pickupLocationId}, Status: ${o.status}, Meal: ${o.mealType}`);
    });

    const today = new Date().toISOString().split('T')[0];
    console.log(`Today: ${today}`);

    process.exit(0);
}

checkOrders().catch(console.error);
