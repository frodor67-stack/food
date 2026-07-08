
import { db } from "../server/db";
import { users } from "@shared/schema";
import { gt } from "drizzle-orm";

async function revertFtpUsers() {
    try {
        // Delete users created after 2025-11-28 13:00 (to remove recent duplicates)
        const cutoffDate = new Date('2025-11-28T13:00:00.000Z');

        console.log(`Deleting users created after ${cutoffDate.toISOString()}...`);

        const result = await db.delete(users)
            .where(gt(users.createdAt, cutoffDate))
            .returning();

        console.log(`Successfully deleted ${result.length} users.`);
        process.exit(0);
    } catch (error) {
        console.error("Error reverting users:", error);
        process.exit(1);
    }
}

revertFtpUsers();
