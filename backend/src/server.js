// Entry point: run migrations, start the HTTP server, stop cleanly on SIGTERM.
const config = require('./config');
const { pool } = require('./db');
const { migrate } = require('./migrate');
const { createApp } = require('./app');

async function start() {
  if (config.migrateOnStart) await migrate();

  const server = createApp().listen(config.port, () => {
    console.log(`ReqTrack API listening on port ${config.port}`);
  });

  // Kubernetes sends SIGTERM before stopping a pod: finish open requests,
  // close the database pool, then exit.
  const shutdown = () => {
    console.log('Shutting down...');
    server.close(() => pool.end().then(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
