// Epics = main requirements of a project, with a priority (FR-03, FR-04)
//   GET    /api/projects/:projectId/epics      list (?archived=, ?priority=, ?search=)
//   POST   /api/projects/:projectId/epics      create
//   GET    /api/epics/:id                      one epic with requirement count
//   PATCH  /api/epics/:id                      edit title / description / priority
//   POST   /api/epics/:id/archive              archive the epic AND its active requirements
//   POST   /api/epics/:id/unarchive            bring back the epic and the requirements
//                                              that were archived together with it
const express = require('express');
const { query, withTransaction } = require('../db');
const { toCamel, rowsToCamel } = require('../utils/case');
const {
  PRIORITIES, validateBody, parseId, parseArchivedFilter, parsePriorityFilter,
} = require('../utils/validate');
const {
  archivedCondition, findProject, findEpic, ensureActive,
} = require('../services/lookups');
const { logActivity } = require('../services/activity');

const epicSchema = {
  title: { type: 'string', required: true, maxLength: 200 },
  description: { type: 'string', maxLength: 5000 },
  priority: { type: 'enum', values: PRIORITIES },
};

const SELECT_EPIC = `
  SELECT e.*,
    (SELECT count(*)::int FROM requirements r
      WHERE r.epic_id = e.id AND r.archived_at IS NULL) AS requirement_count
  FROM epics e`;

// Sort high priority first, then newest first.
const PRIORITY_ORDER = `array_position(ARRAY['critical','high','medium','low']::priority_level[], e.priority)`;

async function loadEpic(id) {
  const { rows } = await query(`${SELECT_EPIC} WHERE e.id = $1`, [id]);
  return toCamel(rows[0]);
}

// ---- /api/projects/:projectId/epics ----
const projectEpics = express.Router({ mergeParams: true });

projectEpics.get('/', async (req, res) => {
  const projectId = parseId(req.params.projectId, 'projectId');
  await findProject({ query }, projectId);

  const params = [projectId];
  let where = `e.project_id = $1 AND ${archivedCondition(parseArchivedFilter(req.query.archived), 'e.archived_at')}`;
  const priority = parsePriorityFilter(req.query.priority);
  if (priority) {
    params.push(priority);
    where += ` AND e.priority = $${params.length}`;
  }
  if (req.query.search) {
    params.push(`%${req.query.search}%`);
    where += ` AND e.title ILIKE $${params.length}`;
  }
  const { rows } = await query(
    `${SELECT_EPIC} WHERE ${where} ORDER BY ${PRIORITY_ORDER}, e.created_at DESC`,
    params,
  );
  res.json(rowsToCamel(rows));
});

projectEpics.post('/', async (req, res) => {
  const projectId = parseId(req.params.projectId, 'projectId');
  const data = validateBody(req.body, epicSchema);
  const epic = await withTransaction(async (client) => {
    const project = await findProject(client, projectId);
    ensureActive(project, 'Project');
    const { rows } = await client.query(
      `INSERT INTO epics (project_id, title, description, priority)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [projectId, data.title, data.description ?? '', data.priority ?? 'medium'],
    );
    await logActivity(client, {
      projectId, entityType: 'epic', entityId: rows[0].id, action: 'created',
      details: { title: data.title },
    });
    return rows[0];
  });
  res.status(201).json(toCamel({ ...epic, requirement_count: 0 }));
});

// ---- /api/epics ----
const epics = express.Router();

epics.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  await findEpic({ query }, id);
  res.json(await loadEpic(id));
});

epics.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const data = validateBody(req.body, epicSchema, { partial: true });
  await withTransaction(async (client) => {
    const epic = await findEpic(client, id);
    await client.query(
      `UPDATE epics SET
         title = COALESCE($2, title),
         description = COALESCE($3, description),
         priority = COALESCE($4, priority),
         updated_at = now()
       WHERE id = $1`,
      [id, data.title, data.description, data.priority],
    );
    await logActivity(client, {
      projectId: epic.project_id, entityType: 'epic', entityId: id, action: 'updated', details: data,
    });
  });
  res.json(await loadEpic(id));
});

epics.post('/:id/archive', async (req, res) => {
  const id = parseId(req.params.id);
  await withTransaction(async (client) => {
    const epic = await findEpic(client, id);
    ensureActive(epic, 'Epic');
    // now() is the same value for the whole transaction, so the epic and its
    // requirements get exactly the same archived_at. Unarchive uses that to
    // find the requirements that were archived together with the epic.
    await client.query('UPDATE epics SET archived_at = now(), updated_at = now() WHERE id = $1', [id]);
    await client.query(
      `UPDATE requirements SET archived_at = now(), updated_at = now()
       WHERE epic_id = $1 AND archived_at IS NULL`,
      [id],
    );
    await logActivity(client, {
      projectId: epic.project_id, entityType: 'epic', entityId: id, action: 'archived',
    });
  });
  res.json(await loadEpic(id));
});

epics.post('/:id/unarchive', async (req, res) => {
  const id = parseId(req.params.id);
  await withTransaction(async (client) => {
    const epic = await findEpic(client, id);
    if (!epic.archived_at) return;
    // Compare inside SQL: JavaScript dates lose the microseconds PostgreSQL keeps.
    await client.query(
      `UPDATE requirements SET archived_at = NULL, updated_at = now()
       WHERE epic_id = $1
         AND archived_at = (SELECT archived_at FROM epics WHERE id = $1)`,
      [id],
    );
    await client.query('UPDATE epics SET archived_at = NULL, updated_at = now() WHERE id = $1', [id]);
    await logActivity(client, {
      projectId: epic.project_id, entityType: 'epic', entityId: id, action: 'unarchived',
    });
  });
  res.json(await loadEpic(id));
});

module.exports = { projectEpics, epics };
