import 'dotenv/config';
import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
    try {
        await pool.query(`ALTER TABLE pickup_locations ADD COLUMN IF NOT EXISTS is_visible_to_users BOOLEAN NOT NULL DEFAULT true`);
        console.log('Column is_visible_to_users added successfully');
    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
run();
