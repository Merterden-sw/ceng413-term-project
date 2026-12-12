// Shared "find it or return 404" helpers, used by several route files.
const { notFound, conflict } = require('../utils/errors');

// SQL fragment for ?archived=... (see parseArchivedFilter in utils/validate.js).
function archivedCondition(filter, column = 'archived_at') {
  if (filter === 'active') return `${column} IS NULL`;
  if (filter === 'archived') return `${column} IS NOT NULL`;
  return 'TRUE';
}

// `lock: true` locks the row until the transaction ends (SELECT ... FOR UPDATE).
async function findProject(db, id, { lock = false } = {}) {
  const { rows } = await db.query(
    `SELECT * FROM projects WHERE id = $1 ${lock ? 'FOR UPDATE' : ''}`,
    [id],
  );
  if (rows.length === 0) throw notFound('Project');
  return rows[0];
}

async function findEpic(db, id) {
  const { rows } = await db.query('SELECT * FROM epics WHERE id = $1', [id]);
  if (rows.length === 0) throw notFound('Epic');
  return rows[0];
}

async function findRequirement(db, id) {
  const { rows } = await db.query('SELECT * FROM requirements WHERE id = $1', [id]);
  if (rows.length === 0) throw notFound('Requirement');
  return rows[0];
}

function ensureActive(row, what) {
  if (row.archived_at) throw conflict(`${what} is archived`);
}

module.exports = { archivedCondition, findProject, findEpic, findRequirement, ensureActive };
