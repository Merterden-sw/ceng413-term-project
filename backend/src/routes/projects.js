// Projects (FR-01, FR-02)
//   GET    /api/projects                       list (?archived=false|true|all, ?search=)
//   POST   /api/projects                       create
//   GET    /api/projects/:id                   one project with counts
//   PATCH  /api/projects/:id                   edit name / description
//   POST   /api/projects/:id/archive           archive
//   POST   /api/projects/:id/unarchive         bring back
const express = require('express');
const { query, withTransaction } = require('../db');
const { toCamel, rowsToCamel } = require('../utils/case');
const { validateBody, parseId, parseArchivedFilter } = require('../utils/validate');
const { archivedCondition, findProject } = require('../services/lookups');
const { logActivity } = require('../services/activity');

const router = express.Router();

const projectSchema = {
  name: { type: 'string', required: true, maxLength: 200 },
  description: { type: 'string', maxLength: 5000 },
};

// Project columns plus how many active epics and requirements it has.
const SELECT_PROJECT = `
  SELECT p.*,
    (SELECT count(*)::int FROM epics e
      WHERE e.project_id = p.id AND e.archived_at IS NULL) AS epic_count,
    (SELECT count(*)::int FROM requirements r
      WHERE r.project_id = p.id AND r.archived_at IS NULL) AS requirement_count
  FROM projects p`;

router.get('/', async (req, res) => {
  const archived = parseArchivedFilter(req.query.archived);
  const params = [];
  let where = archivedCondition(archived, 'p.archived_at');
  if (req.query.search) {
    params.push(`%${req.query.search}%`);
    where += ` AND p.name ILIKE $${params.length}`;
  }
  const { rows } = await query(`${SELECT_PROJECT} WHERE ${where} ORDER BY p.created_at DESC`, params);
  res.json(rowsToCamel(rows));
});

router.post('/', async (req, res) => {
  const data = validateBody(req.body, projectSchema);
  const project = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'INSERT INTO projects (name, description) VALUES ($1, $2) RETURNING *',
      [data.name, data.description ?? ''],
    );
    const created = rows[0];
    await logActivity(client, {
      projectId: created.id, entityType: 'project', entityId: created.id, action: 'created',
    });
    return created;
  });
  res.status(201).json(toCamel({ ...project, epic_count: 0, requirement_count: 0 }));
});

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  await findProject({ query }, id);
  const { rows } = await query(`${SELECT_PROJECT} WHERE p.id = $1`, [id]);
  res.json(toCamel(rows[0]));
});

router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const data = validateBody(req.body, projectSchema, { partial: true });
  await withTransaction(async (client) => {
    await findProject(client, id, { lock: true });
    await client.query(
      `UPDATE projects SET
         name = COALESCE($2, name),
         description = COALESCE($3, description),
         updated_at = now()
       WHERE id = $1`,
      [id, data.name, data.description],
    );
    await logActivity(client, {
      projectId: id, entityType: 'project', entityId: id, action: 'updated', details: data,
    });
  });
  const { rows } = await query(`${SELECT_PROJECT} WHERE p.id = $1`, [id]);
  res.json(toCamel(rows[0]));
});

// archive = true sets archived_at, false clears it.
function archiveHandler(archive) {
  return async (req, res) => {
    const id = parseId(req.params.id);
    await withTransaction(async (client) => {
      await findProject(client, id, { lock: true });
      await client.query(
        `UPDATE projects SET archived_at = ${archive ? 'now()' : 'NULL'}, updated_at = now()
         WHERE id = $1`,
        [id],
      );
      await logActivity(client, {
        projectId: id, entityType: 'project', entityId: id,
        action: archive ? 'archived' : 'unarchived',
      });
    });
    const { rows } = await query(`${SELECT_PROJECT} WHERE p.id = $1`, [id]);
    res.json(toCamel(rows[0]));
  };
}

router.post('/:id/archive', archiveHandler(true));
router.post('/:id/unarchive', archiveHandler(false));

module.exports = router;
