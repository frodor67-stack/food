import pg from 'pg';

const { Client } = pg;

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

        const queries = [
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_permissions text[]`,
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS supplier_report_format text`,
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS allowed_organization_ids integer[]`,
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS allowed_pickup_location_ids integer[]`,
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS allowed_meal_types text[]`,
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_menu text DEFAULT 'russian'`,
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS qr_code text`,
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_code text`,
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_id text`,
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS email text`,
            `ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name text`
        ];

        for (const query of queries) {
            try {
                await client.query(query);
                console.log(`Executed: ${query}`);
            } catch (err: any) {
                console.error(`Error executing ${query}:`, err.message);
            }
        }

        console.log("Schema update completed.");
    } catch (err) {
        console.error("Connection error:", err);
    } finally {
        await client.end();
    }
}

main();
