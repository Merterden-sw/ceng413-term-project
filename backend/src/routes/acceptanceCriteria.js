// Acceptance criteria of a requirement (part of FR-05 / FR-06)
//   GET    /api/requirements/:requirementId/acceptance-criteria   list in order
//   POST   /api/requirements/:requirementId/acceptance-criteria   add (goes to the end
//                                                                 unless "position" is sent)
//   PATCH  /api/acceptance-criteria/:id                           edit description / position
//   DELETE /api/acceptance-criteria/:id                           remove
const express = require('express');
const { query, withTransaction } = require('../db');
const { toCamel, rowsToCamel } = require('../utils/case');
const { notFound } = require('../utils/errors');
const { validateBody, parseId } = require('../utils/validate');
const { findRequirement, ensureActive } = require('../services/lookups');
const { logActivity } = require('../services/activity');

const criterionSchema = {
  description: { type: 'string', required: true, maxLength: 5000 },
  position: { type: 'int', min: 0 },
};

async function findCriterion(db, id) {
  const { rows } = await db.query(
    `SELECT ac.*, r.project_id FROM acceptance_criteria ac
     JOIN requirements r ON r.id = ac.requirement_id
     WHERE ac.id = $1`,
    [id],
  );
  if (rows.length === 0) throw notFound('Acceptance criterion');
  return rows[0];
}

// ---- /api/requirements/:requirementId/acceptance-criteria ----
const requirementCriteria = express.Router({ mergeParams: true });

requirementCriteria.get('/', async (req, res) => {
  const requirementId = parseId(req.params.requirementId, 'requirementId');
  await findRequirement({ query }, requirementId);
  const { rows } = await query(
    'SELECT * FROM acceptance_criteria WHERE requirement_id = $1 ORDER BY position, id',
    [requirementId],
  );
  res.json(rowsToCamel(rows));
});

requirementCriteria.post('/', async (req, res) => {
  const requirementId = parseId(req.params.requirementId, 'requirementId');
  const data = validateBody(req.body, criterionSchema);
  const created = await withTransaction(async (client) => {
    const requirement = await findRequirement(client, requirementId);
    ensureActive(requirement, 'Requirement');
    const { rows } = await client.query(
      `INSERT INTO acceptance_criteria (requirement_id, description, position)
       VALUES ($1, $2, COALESCE($3,
         (SELECT COALESCE(MAX(position), -1) + 1 FROM acceptance_criteria WHERE requirement_id = $1)))
       RETURNING *`,
      [requirementId, data.description, data.position],
    );
    await logActivity(client, {
      projectId: requirement.project_id, entityType: 'requirement', entityId: requirementId,
      action: 'criterion_added', details: { criterionId: rows[0].id },
    });
    return rows[0];
  });
  res.status(201).json(toCamel(created));
});

// ---- /api/acceptance-criteria ----
const criteria = express.Router();

criteria.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const data = validateBody(req.body, criterionSchema, { partial: true });
  const updated = await withTransaction(async (client) => {
    const criterion = await findCriterion(client, id);
    const { rows } = await client.query(
      `UPDATE acceptance_criteria SET
         description = COALESCE($2, description),
         position = COALESCE($3, position),
         updated_at = now()
       WHERE id = $1 RETURNING *`,
      [id, data.description, data.position],
    );
    await logActivity(client, {
      projectId: criterion.project_id, entityType: 'requirement',
      entityId: criterion.requirement_id, action: 'criterion_updated', details: { criterionId: id },
    });
    return rows[0];
  });
  res.json(toCamel(updated));
});

criteria.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  await withTransaction(async (client) => {
    const criterion = await findCriterion(client, id);
    await client.query('DELETE FROM acceptance_criteria WHERE id = $1', [id]);
    await logActivity(client, {
      projectId: criterion.project_id, entityType: 'requirement',
      entityId: criterion.requirement_id, action: 'criterion_deleted', details: { criterionId: id },
    });
  });
  res.status(204).end();
});

module.exports = { requirementCriteria, criteria };
