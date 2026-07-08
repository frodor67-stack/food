
import { db } from "../server/db";
import { users } from "../shared/schema";
import { eq } from "drizzle-orm";

async function ensureTestUsers() {
    console.log("Ensuring test users exist...");
    const { hashPassword } = await import("../server/services/password.service");
    const passwordHash = await hashPassword("123456");

    const testUsers = [
        { username: "test_user", role: "user", password: passwordHash, fullName: "Test User" },
        { username: "test_admin", role: "admin", password: passwordHash, fullName: "Test Admin" },
        { username: "test_superadmin", role: "superadmin", password: passwordHash, fullName: "Test SuperAdmin" },
        { username: "test_operator", role: "operator", password: passwordHash, fullName: "Test Operator" }
    ];

    for (const user of testUsers) {
        const existing = await db.query.users.findFirst({
            where: eq(users.username, user.username)
        });

        if (!existing) {
            console.log(`Creating ${user.role}: ${user.username}`);
            await db.insert(users).values({
                username: user.username,
                password: user.password,
                role: user.role,
                fullName: user.fullName,
                preferredMenu: "russian"
            });
        } else {
            console.log(`User ${user.username} already exists.`);
            // Update password to ensure it's known
            await db.update(users)
                .set({ password: user.password })
                .where(eq(users.id, existing.id));
        }
    }
    console.log("Test users ready.");
    process.exit(0);
}

ensureTestUsers().catch(console.error);
