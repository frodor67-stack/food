import pkg from 'pg';
const { Pool } = pkg;
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

try {
  const dbUrl = new URL(process.env.DATABASE_URL);
  console.log(`[DB] Initializing connection to host: ${dbUrl.host}, database: ${dbUrl.pathname.slice(1)}, user: ${dbUrl.username}`);
} catch (e) {
  console.log(`[DB] Using connection string (formatting check): ${process.env.DATABASE_URL.slice(0, 15)}...`);
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });