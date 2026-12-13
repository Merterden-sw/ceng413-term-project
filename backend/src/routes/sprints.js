const express = require('express');
const { pool } = require('../db');
const { badRequest } = require('../utils/errors');
const { validateBody, parseId } = require('../utils/validate');
const {
  SPRINT_STATUSES,
  findSprint,
  listProjectSprints,
  createSprintInDb,
  updateSprintInDb,
  listSprintRequirements,
  addRequirementToSprintInDb,
  removeRequirementFromSprintInDb,
} = require('../services/sprints');

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function assertIsoDateIfPresent(obj, field) {
  if (!Object.prototype.hasOwnProperty.call(obj, field)) return;
  const val = obj[field];
  if (val === null || val === '') {
    obj[field] = null;
    return;
  }
  if (!ISO_DATE_RE.test(val) || Number.isNaN(Date.parse(`${val}T00:00:00Z`))) {
    throw badRequest('Validation failed', [`${field} must be a valid YYYY-MM-DD date`]);
  }
}

const createSprintSchema = {
  name: { type: 'string', required: true, maxLength: 200 },
  goal: { type: 'string', maxLength: 5000 },
  status: { type: 'enum', values: SPRINT_STATUSES },
  start_date: { type: 'string', nullable: true, maxLength: 30 },
  end_date: { type: 'string', nullable: true, maxLength: 30 },
};

const updateSprintSchema = {
  name: { type: 'string', required: true, maxLength: 200 },
  goal: { type: 'string', maxLength: 5000 },
  status: { type: 'enum', values: SPRINT_STATUSES },
  start_date: { type: 'string', nullable: true, maxLength: 30 },
  end_date: { type: 'string', nullable: true, maxLength: 30 },
};

const sprintRequirementSchema = {
  requirement_id: { type: 'int', required: true, min: 1 },
};

const projectSprints = express.Router({ mergeParams: true });

projectSprints.get('/', async (req, res, next) => {
  try {
    const projectId = parseId(req.params.projectId, 'projectId');
    const rows = await listProjectSprints(pool, projectId);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

projectSprints.post('/', async (req, res, next) => {
  try {
    const projectId = parseId(req.params.projectId, 'projectId');
    const data = validateBody(req.body, createSprintSchema);
    assertIsoDateIfPresent(data, 'start_date');
    assertIsoDateIfPresent(data, 'end_date');
    const created = await createSprintInDb(pool, projectId, data);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

const sprints = express.Router();

sprints.get('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const [sprint, requirements] = await Promise.all([
      findSprint(pool, id),
      listSprintRequirements(pool, id),
    ]);
    res.json({ ...sprint, requirements });
  } catch (err) {
    next(err);
  }
});

sprints.patch('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const patch = validateBody(req.body, updateSprintSchema, { partial: true });
    assertIsoDateIfPresent(patch, 'start_date');
    assertIsoDateIfPresent(patch, 'end_date');
    const updated = await updateSprintInDb(pool, id, patch);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

sprints.get('/:id/requirements', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const rows = await listSprintRequirements(pool, id);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

sprints.post('/:id/requirements', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const { requirement_id: requirementId } = validateBody(req.body, sprintRequirementSchema);
    const result = await addRequirementToSprintInDb(pool, id, requirementId);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

sprints.delete('/:id/requirements/:requirementId', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const requirementId = parseId(req.params.requirementId, 'requirementId');
    const result = await removeRequirementFromSprintInDb(pool, id, requirementId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = { projectSprints, sprints };