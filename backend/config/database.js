// ONE shared MySQL connection pool. Every feature's "Database" file imports this.
// Works both locally (plain MySQL) and online (TiDB / Aiven with SSL).
const mysql = require("mysql2/promise");

// Turn SSL on only when DB_SSL=true (cloud). Local MySQL leaves it off.
function buildSsl() {
  if (String(process.env.DB_SSL).toLowerCase() !== "true") return undefined;

  const ssl = { minVersion: "TLSv1.2", rejectUnauthorized: true };

  // Aiven needs its CA certificate. TiDB does not (its CA is already trusted).
  // The cert can be pasted into DB_CA with real newlines or with literal \n.
  if (process.env.DB_CA) {
    ssl.ca = process.env.DB_CA.replace(/\\n/g, "\n");
  }
  return ssl;
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "diu_shomonnoy",
  ssl: buildSsl(),
  waitForConnections: true,
  connectionLimit: 10,
  connectTimeout: 20000,      // cloud DBs can be slow on the first connection
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  dateStrings: true,          // dates come back as plain text (the frontend shows them directly)
});

module.exports = pool;