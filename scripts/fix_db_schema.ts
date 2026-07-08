import pg from 'pg';
import fs from 'fs';
import path from 'path';

const { Client } = pg;

// Read .env manually since we're not running with --env-file here easily (or we can just reuse tsx --env-file)
// But for safety let's just try to parse it if process.env.DATABASE_URL is missing.
// However, the user runs `tsx server/index.ts` with `--env-file=.env`. 
// I will run this script with `npx tsx --env-file=.env scripts/fix_db_schema.ts`.

async function main() {
    if (!process.env.DATABASE_URL) {
        console.error("DATABASE_URL is not set");
        process.exit(1);
    }

    const client = new Client({
        connectionString: process.env.DATABASE_URL,
    });

    try {
        await client.connect();
        console.log("Connected to database");

        // 1. Rename allowedLocationIds -> allowed_location_ids
        const checkCol1 = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='users' AND column_name='allowedLocationIds'
    `);

        if (checkCol1.rows.length > 0) {
            // Check if target column already exists
            const checkTarget = await client.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name='users' AND column_name='allowed_location_ids'
      `);

            if (checkTarget.rows.length > 0) {
                console.log("Both allowedLocationIds and allowed_location_ids exist. Migrating data...");
                // Copy data from old to new if new is null
                await client.query(`
          UPDATE users 
          SET allowed_location_ids = "allowedLocationIds" 
          WHERE allowed_location_ids IS NULL AND "allowedLocationIds" IS NOT NULL
        `);
                console.log("Data migrated. Dropping allowedLocationIds...");
                await client.query(`ALTER TABLE users DROP COLUMN "allowedLocationIds"`);
            } else {
                console.log("Renaming allowedLocationIds to allowed_location_ids...");
                await client.query(`ALTER TABLE users RENAME COLUMN "allowedLocationIds" TO allowed_location_ids`);
            }
            console.log("Done.");
        } else {
            console.log("allowedLocationIds column not found (already renamed or deleted?)");
        }

        // Check for other potential camelCase columns that should be snake_case
        // allowedMealTypes -> allowed_meal_types
        const checkCol2 = await client.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name='users' AND column_name='allowedMealTypes'
      `);

        if (checkCol2.rows.length > 0) {
            console.log("Renaming allowedMealTypes to allowed_meal_types...");
            await client.query(`ALTER TABLE users RENAME COLUMN "allowedMealTypes" TO allowed_meal_types`);
            console.log("Done.");
        }

        // Verify if admin_permissions exists, if not, we let db:push handle it (or create it here).
        // Better to let db:push handle creation of new columns. This script is for RENAME to avoid data loss.

    } catch (err) {
        console.error("Error executing schema fix:", err);
    } finally {
        await client.end();
    }
}

main();
