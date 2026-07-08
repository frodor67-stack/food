import pg from 'pg';
const { Pool } = pg;

// Usage: node --env-file=.env scripts/test-db-connection.js

console.log("--- FoodOrder Database Connection Test ---");

if (!process.env.DATABASE_URL) {
    console.error("❌ Error: DATABASE_URL is not set.");
    console.error("Please run with: node --env-file=.env scripts/test-db-connection.js");
    process.exit(1);
}

// Mask password for safe logging
const maskedUrl = process.env.DATABASE_URL.replace(/:([^:@]+)@/, ':****@');
console.log(`Using DATABASE_URL: ${maskedUrl}`);

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
});

pool.connect()
    .then(client => {
        console.log("✅ Authentication successful!");
        return client.query('SELECT NOW() as now, current_user as db_user, current_database() as db_name')
            .then(res => {
                console.log(`Connected to database: "${res.rows[0].db_name}"`);
                console.log(`Logged in as user: "${res.rows[0].db_user}"`);
                console.log(`Server time: ${res.rows[0].now}`);
                client.release();
                pool.end();
                process.exit(0);
            })
            .catch(e => {
                console.error("❌ Query failed:", e.message);
                client.release();
                pool.end();
                process.exit(1);
            });
    })
    .catch(err => {
        console.error("\n❌ Connection Failed!");
        console.error(`Error Code: ${err.code}`);
        console.error(`Message: ${err.message}`);

        if (err.code === '28P01') { // invalid_password
            console.error("\n💡 DIAGNOSIS: Password authentication failed.");
            console.error("1. Check the password in your .env file.");
            console.error("2. If your password contains special characters (like #, @, :), they MUST be URL encoded.");
            console.error("   Example: 'pass#word' should be written as 'pass%23word'");
            console.error("   Example: 'user@domain' should be written as 'user%40domain'");
        } else if (err.code === '3D000') { // invalid_catalog_name
            console.error("\n💡 DIAGNOSIS: Database does not exist.");
            console.error("   Check the database name at the end of DATABASE_URL.");
        } else if (err.code === 'ENOTFOUND') {
            console.error("\n💡 DIAGNOSIS: Host not found.");
            console.error("   Check the hostname in DATABASE_URL.");
        }

        pool.end();
        process.exit(1);
    });
