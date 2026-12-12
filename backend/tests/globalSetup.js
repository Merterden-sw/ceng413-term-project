// Runs once before all tests: creates the tables in the test database.
module.exports = async () => {
  require('./setupEnv');
  const { migrate } = require('../src/migrate');
  const { pool } = require('../src/db');
  await migrate({ log: () => {} });
  await pool.end();
};
