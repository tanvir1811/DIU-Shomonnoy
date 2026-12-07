// Usage:  node scripts/initDb.js
// Cloud:  ENV_FILE=.env.cloud node scripts/initDb.js
require("dotenv").config({ path: process.env.ENV_FILE || ".env" });
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

const SCHEMA_PATH = path.join(__dirname, "..", "database", "schema.sql"); // adjust if needed

(async () => {
  const ssl =
    String(process.env.DB_SSL).toLowerCase() === "true"
      ? {
          minVersion: "TLSv1.2",
          rejectUnauthorized: true,
          ...(process.env.DB_CA ? { ca: process.env.DB_CA.replace(/\\n/g, "\n") } : {}),
        }
      : undefined;

  const dbName = process.env.DB_NAME || "diu_shomonnoy";

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    multipleStatements: true,
    ssl,
  });

  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4`);
  } catch (e) {
    console.warn("Could not create database (fine if it already exists):", e.message);
  }
  await conn.changeUser({ database: dbName });

  // The provider's database is chosen by DB_NAME, so drop these two lines from the file.
  const sql = fs
    .readFileSync(SCHEMA_PATH, "utf8")
    .replace(/^\s*CREATE DATABASE[^;]*;/im, "")
    .replace(/^\s*USE[^;]*;/im, "");

  await conn.query(sql);
  const [tables] = await conn.query("SHOW TABLES");
  console.log(`Done. ${tables.length} tables in "${dbName}":`);
  console.log(tables.map((t) => Object.values(t)[0]).join(", "));
  await conn.end();
})().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});