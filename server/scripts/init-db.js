/**
 * Applies db/schema.sql against the MySQL server described by your .env
 * file. Safe to re-run — every statement in schema.sql uses
 * IF NOT EXISTS / is additive.
 *
 * Usage:
 *   npm run db:init
 */
require("dotenv").config({ path: ".env.local" });
require("dotenv").config({ path: ".env" }); // fallback if you used .env instead

const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

async function main() {
  const schemaPath = path.join(__dirname, "..", "db", "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");

  console.log(`Connecting to ${process.env.DB_HOST || "localhost"}:${process.env.DB_PORT || 3306} as ${process.env.DB_USER || "root"}...`);

  // multipleStatements is only enabled for this one-off script — the
  // app's regular pool (src/lib/db.ts) deliberately leaves it off, since
  // allowing multi-statement execution on a connection that also takes
  // user input is a SQL-injection risk surface you don't want in
  // request-handling code.
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    multipleStatements: true,
  });

  try {
    console.log("Applying db/schema.sql ...");
    await connection.query(sql);
    console.log("✅ Schema applied successfully.");
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error("❌ Failed to initialize database:");
  console.error(err.message);
  process.exit(1);
});
