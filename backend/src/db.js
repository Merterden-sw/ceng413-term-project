// One shared connection pool for the whole app.
// The app keeps no state of its own: every piece of data lives in PostgreSQL.
const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : undefined,
  max: config.dbPoolMax,
});

// Run a single query.
function query(text, params) {
  return pool.query(text, params);
}

// Run several queries in one transaction: all of them succeed, or none.
// Usage: await withTransaction(async (client) => { await client.query(...); });
async function withTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, withTransaction };
