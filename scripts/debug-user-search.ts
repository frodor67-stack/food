
import { db } from "../server/db.js";
import { users } from "../shared/schema.js";
import { eq } from "drizzle-orm";

async function checkUserExists() {
    const employeeId = "3650";
    console.log(`Checking user existence for employeeId: '${employeeId}'`);

    const user = await db.select().from(users).where(eq(users.employeeId, employeeId)).limit(1);

    if (user.length > 0) {
        console.log("User FOUND in DB:");
        console.log(JSON.stringify(user[0], null, 2));
    } else {
        console.log("User NOT FOUND in DB searching by employeeId.");

        // Let's print all users to see what's wrong with employeeId column
        const allUsers = await db.select().from(users);
        const target = allUsers.find(u => u.username === "3650");
        if (target) {
            console.log("BUT User exists with username '3650'. Here is the record:");
            console.log(JSON.stringify(target, null, 2));
            console.log(`Actual employeeId value: '${target.employeeId}'`);
            console.log(`Length of employeeId: ${target.employeeId?.length}`);
            console.log(`Char codes of employeeId: ${target.employeeId?.split('').map(c => c.charCodeAt(0)).join(',')}`);
        }
    }
    process.exit(0);
}

checkUserExists().catch(console.error);
