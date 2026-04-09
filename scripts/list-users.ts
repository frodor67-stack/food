
import { db } from "../server/db";
import { users } from "@shared/schema";
import { desc } from "drizzle-orm";

async function listUsers() {
    try {
        const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
        console.log("Current Users:");
        console.table(allUsers.map(u => ({
            id: u.id,
            username: u.username,
            role: u.role,
            employeeId: u.employeeId,
            createdAt: u.createdAt
        })));
        process.exit(0);
    } catch (error) {
        console.error("Error listing users:", error);
        process.exit(1);
    }
}

listUsers();
