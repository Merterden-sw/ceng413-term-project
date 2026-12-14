// Functional requirements (FR-05 .. FR-08)
//   GET    /api/projects/:projectId/requirements   list with filters:
//            ?epicId=  ?priority=  ?search=  ?archived=false|true|all
//   POST   /api/epics/:epicId/requirements         create under an epic
//   GET    /api/requirements/:id                   detail + acceptance criteria + linked tests
//   PATCH  /api/requirements/:id                   edit (also move to another epic: epicId)
//   POST   /api/requirements/:id/archive
//   POST   /api/requirements/:id/unarchive
//   GET    /api/requirements/:id/test-cases        linked test cases (FR-08)
//
// Every requirement gets a readable key per project: REQ-1, REQ-2, ...
const express = require('express');
const { query, withTransaction } = require('../db');
const { toCamel, rowsToCamel } = require('../utils/case');
const { badRequest } = require('../utils/errors');
const {
  PRIORITIES, validateBody, parseId, parseArchivedFilter, parsePriorityFilter,
} = require('../utils/validate');
const {
  archivedCondition, findProject, findEpic, findRequirement, ensureActive,
} = require('../services/lookups');
const { logActivity } = require('../services/activity');
const { computeRequirementDerivedStatus } = require('../services/executions');

const requirementSchema = {
  title: { type: 'string', required: true, maxLength: 200 },
  description: { type: 'string', maxLength: 10000 },
  priority: { type: 'enum', values: PRIORITIES },
};
const updateSchema = { ...requirementSchema, epicId: { type: 'int', min: 1 } };

const SELECT_REQUIREMENT = `
  SELECT r.*, 'REQ-' || r.number AS key, e.title AS epic_title,
    (SELECT count(*)::int FROM acceptance_criteria ac
      WHERE ac.requirement_id = r.id) AS acceptance_criteria_count,
    (SELECT count(*)::int FROM requirement_test_cases rtc
      WHERE rtc.requirement_id = r.id) AS test_case_count
  FROM requirements r
  JOIN epics e ON e.id = r.epic_id`;

async function loadRequirement(id) {
  const { rows } = await query(`${SELECT_REQUIREMENT} WHERE r.id = $1`, [id]);
  const requirement = toCamel(rows[0]);
  const statusInfo = await computeRequirementDerivedStatus({ query }, id);
  return {
    ...requirement,
    status: statusInfo.derived_status,
  };
}

async function loadLinkedTestCases(requirementId) {
  const { rows } = await query(
    `SELECT tc.id, tc.title, tc.archived_at,
       (SELECT count(*)::int FROM test_steps ts WHERE ts.test_case_id = tc.id) AS step_count
     FROM requirement_test_cases rtc
     JOIN test_cases tc ON tc.id = rtc.test_case_id
     WHERE rtc.requirement_id = $1
     ORDER BY tc.id`,
    [requirementId],
  );
  return rowsToCamel(rows);
}

// ---- /api/projects/:projectId/requirements ----
const projectRequirements = express.Router({ mergeParams: true });

projectRequirements.get('/', async (req, res) => {
  const projectId = parseId(req.params.projectId, 'projectId');
  await findProject({ query }, projectId);

  const params = [projectId];
  let where = `r.project_id = $1 AND ${archivedCondition(parseArchivedFilter(req.query.archived), 'r.archived_at')}`;
  if (req.query.epicId !== undefined) {
    params.push(parseId(req.query.epicId, 'epicId'));
    where += ` AND r.epic_id = $${params.length}`;
  }
  const priority = parsePriorityFilter(req.query.priority);
  if (priority) {
    params.push(priority);
    where += ` AND r.priority = $${params.length}`;
  }
  if (req.query.search) {
    params.push(`%${req.query.search}%`);
    where += ` AND (r.title ILIKE $${params.length} OR r.description ILIKE $${params.length}`
      + ` OR ('REQ-' || r.number) ILIKE $${params.length})`;
  }
  const { rows } = await query(`${SELECT_REQUIREMENT} WHERE ${where} ORDER BY r.number`, params);
  const requirementsWithStatus = [];
  for (const row of rows) {
    const requirement = toCamel(row);
    const statusInfo = await computeRequirementDerivedStatus({ query }, requirement.id);
    requirementsWithStatus.push({
      ...requirement,
      status: statusInfo.derived_status,
    });
  }
  res.json(requirementsWithStatus);
});

// ---- /api/epics/:epicId/requirements ----
const epicRequirements = express.Router({ mergeParams: true });

epicRequirements.post('/', async (req, res) => {
  const epicId = parseId(req.params.epicId, 'epicId');
  const data = validateBody(req.body, requirementSchema);
  const id = await withTransaction(async (client) => {
    const epic = await findEpic(client, epicId);
    ensureActive(epic, 'Epic');
    // Locking the project row makes two requests at the same time wait for each
    // other, so they can't both take the same REQ number.
    const project = await findProject(client, epic.project_id, { lock: true });
    ensureActive(project, 'Project');
    const { rows } = await client.query(
      `INSERT INTO requirements (project_id, epic_id, number, title, description, priority)
       VALUES ($1, $2,
         (SELECT COALESCE(MAX(number), 0) + 1 FROM requirements WHERE project_id = $1),
         $3, $4, $5)
       RETURNING id, number`,
      [project.id, epicId, data.title, data.description ?? '', data.priority ?? 'medium'],
    );
    await logActivity(client, {
      projectId: project.id, entityType: 'requirement', entityId: rows[0].id, action: 'created',
      details: { key: `REQ-${rows[0].number}`, title: data.title },
    });
    return rows[0].id;
  });
  res.status(201).json(await loadRequirement(id));
});

// ---- /api/requirements ----
const requirements = express.Router();

requirements.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  await findRequirement({ query }, id);
  const requirement = await loadRequirement(id);
  const { rows: criteria } = await query(
    'SELECT * FROM acceptance_criteria WHERE requirement_id = $1 ORDER BY position, id',
    [id],
  );
  res.json({
    ...requirement,
    acceptanceCriteria: rowsToCamel(criteria),
    testCases: await loadLinkedTestCases(id),
  });
});

requirements.get('/:id/test-cases', async (req, res) => {
  const id = parseId(req.params.id);
  await findRequirement({ query }, id);
  res.json(await loadLinkedTestCases(id));
});

requirements.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const data = validateBody(req.body, updateSchema, { partial: true });
  await withTransaction(async (client) => {
    const requirement = await findRequirement(client, id);
    if (data.epicId !== undefined && data.epicId !== requirement.epic_id) {
      const target = await findEpic(client, data.epicId);
      if (target.project_id !== requirement.project_id) {
        throw badRequest('epicId must belong to the same project');
      }
      ensureActive(target, 'Target epic');
    }
    await client.query(
      `UPDATE requirements SET
         title = COALESCE($2, title),
         description = COALESCE($3, description),
         priority = COALESCE($4, priority),
         epic_id = COALESCE($5, epic_id),
         updated_at = now()
       WHERE id = $1`,
      [id, data.title, data.description, data.priority, data.epicId],
    );
    await logActivity(client, {
      projectId: requirement.project_id, entityType: 'requirement', entityId: id,
      action: 'updated', details: data,
    });
  });
  res.json(await loadRequirement(id));
});

function archiveHandler(archive) {
  return async (req, res) => {
    const id = parseId(req.params.id);
    await withTransaction(async (client) => {
      const requirement = await findRequirement(client, id);
      if (!archive) {
        // A requirement can't come back while its epic is still archived.
        ensureActive(await findEpic(client, requirement.epic_id), 'Epic');
      }
      await client.query(
        `UPDATE requirements SET archived_at = ${archive ? 'COALESCE(archived_at, now())' : 'NULL'},
           updated_at = now()
         WHERE id = $1`,
        [id],
      );
      await logActivity(client, {
        projectId: requirement.project_id, entityType: 'requirement', entityId: id,
        action: archive ? 'archived' : 'unarchived',
      });
    });
    res.json(await loadRequirement(id));
  };
}

requirements.post('/:id/archive', archiveHandler(true));
requirements.post('/:id/unarchive', archiveHandler(false));

module.exports = { projectRequirements, epicRequirements, requirements };
