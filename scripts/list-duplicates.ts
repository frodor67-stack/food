
import { db } from "../server/db";
import { users } from "../shared/schema";
import { sql } from "drizzle-orm";

async function listDuplicates() {
  console.log("Searching for duplicates...");

  // Find users with the same full name
  const duplicates = await db.execute(sql`
    SELECT full_name, COUNT(*) as count, array_agg(id) as ids, array_agg(username) as usernames, array_agg(employee_id) as employee_ids
    FROM users
    GROUP BY full_name
    HAVING COUNT(*) > 1
  `);

  console.log(`Found ${duplicates.rows.length} groups of duplicates by Full Name:`);

  for (const dup of duplicates.rows) {
    console.log(`\nName: ${dup.full_name}`);
    console.log(`Count: ${dup.count}`);
    console.log(`IDs: ${dup.ids}`);
    console.log(`Usernames: ${dup.usernames}`);
    console.log(`Employee IDs: ${dup.employee_ids}`);
  }

  process.exit(0);
}

listDuplicates().catch(console.error);
