
import { db } from "../server/db";
import { users } from "@shared/schema";
import { sql } from "drizzle-orm";

async function clearUsers() {
  try {
    console.log("Deleting all users...");
    await db.delete(users);
    console.log("All users deleted successfully.");
    process.exit(0);
  } catch (error) {
    console.error("Error deleting users:", error);
    process.exit(1);
  }
}

clearUsers();
