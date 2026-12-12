// Tests use their own database so they never touch real data.
// Override with TEST_DATABASE_URL (the CI pipeline does this).
const DEFAULT_TEST_DB = 'postgres://postgres:postgres@localhost:5432/reqtrack_test';

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || DEFAULT_TEST_DB;
process.env.NODE_ENV = 'test';

module.exports = { DEFAULT_TEST_DB };
