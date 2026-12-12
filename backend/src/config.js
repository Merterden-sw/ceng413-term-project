// All settings come from environment variables (course rule: no secrets in code).
// VibeHub, Docker or your shell sets them; see .env.example for the list.

function readInt(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number.parseInt(raw, 10);
  if (Number.isNaN(value)) {
    throw new Error(`Environment variable ${name} must be a number, got "${raw}"`);
  }
  return value;
}

const config = {
  port: readInt('PORT', 8080),
  // If DATABASE_URL is empty, the pg library falls back to PGHOST, PGUSER,
  // PGPASSWORD, PGDATABASE and PGPORT.
  databaseUrl: process.env.DATABASE_URL || undefined,
  databaseSsl: process.env.DATABASE_SSL === 'true',
  dbPoolMax: readInt('DB_POOL_MAX', 10),
  // Run database migrations when the server starts (safe to run many times).
  migrateOnStart: process.env.MIGRATE_ON_START !== 'false',
  // Comma separated list of allowed browser origins, or "*" for any.
  corsOrigin: process.env.CORS_ORIGIN || '*',
  nodeEnv: process.env.NODE_ENV || 'development',
};

module.exports = config;
