const express = require('express');
const { pool } = require('../db');
const { validateBody, parseId, parseArchivedFilter } = require('../utils/validate');
const { archivedCondition, findProject, findRequirement } = require('../services/lookups');
const {
  findTestCase,
  listTestSteps,
  listLinkedRequirements,
  createTestCaseInDb,
  linkTestCaseToRequirementInDb,
  addTestStepInDb,
  cloneTestCaseInDb,
} = require('../services/testCases');

const createTestCaseSchema = {
  title: { type: 'string', required: true, maxLength: 200 },
  description: { type: 'string', maxLength: 5000 },
  preconditions: { type: 'string', maxLength: 5000 },
};

const linkRequirementSchema = {
  requirement_id: { type: 'int', required: true, min: 1 },
};

const createStepSchema = {
  position: { type: 'int', min: 1 },
  action: { type: 'string', required: true, maxLength: 5000 },
  expected_result: { type: 'string', maxLength: 5000 },
};

const cloneTestCaseSchema = {
  title: { type: 'string', maxLength: 200 },
  description: { type: 'string', maxLength: 5000 },
  preconditions: { type: 'string', maxLength: 5000 },
};

const projectTestCases = express.Router({ mergeParams: true });

projectTestCases.get('/', async (req, res, next) => {
  try {
    const projectId = parseId(req.params.projectId, 'projectId');
    await findProject(pool, projectId);
    const archivedFilter = parseArchivedFilter(req.query.archived);
    const whereArchived = archivedCondition(archivedFilter, 'tc.archived_at');

    const { rows } = await pool.query(
      `SELECT tc.*,
              (SELECT COUNT(*)::int FROM test_steps ts WHERE ts.test_case_id = tc.id) AS step_count,
              (SELECT COUNT(*)::int FROM requirement_test_cases rtc WHERE rtc.test_case_id = tc.id) AS requirement_count
       FROM test_cases tc
       WHERE tc.project_id = $1 AND ${whereArchived}
       ORDER BY tc.id DESC`,
      [projectId],
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

projectTestCases.post('/', async (req, res, next) => {
  try {
    const projectId = parseId(req.params.projectId, 'projectId');
    const data = validateBody(req.body, createTestCaseSchema);
    const created = await createTestCaseInDb(pool, projectId, data);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

const requirementTestCases = express.Router({ mergeParams: true });

requirementTestCases.get('/', async (req, res, next) => {
  try {
    const requirementId = parseId(req.params.requirementId, 'requirementId');
    await findRequirement(pool, requirementId);
    const { rows } = await pool.query(
      `SELECT tc.*
       FROM requirement_test_cases rtc
       JOIN test_cases tc ON tc.id = rtc.test_case_id
       WHERE rtc.requirement_id = $1 AND tc.archived_at IS NULL
       ORDER BY tc.id ASC`,
      [requirementId],
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

const testCases = express.Router();

testCases.get('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const testCase = await findTestCase(pool, id);
    const [steps, requirements] = await Promise.all([
      listTestSteps(pool, id),
      listLinkedRequirements(pool, id),
    ]);
    res.json({ ...testCase, steps, requirements });
  } catch (err) {
    next(err);
  }
});

testCases.post('/:id/requirements', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const { requirement_id: requirementId } = validateBody(req.body, linkRequirementSchema);
    const result = await linkTestCaseToRequirementInDb(pool, id, requirementId);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

testCases.post('/:id/steps', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const data = validateBody(req.body, createStepSchema);
    const step = await addTestStepInDb(pool, id, data);
    res.status(201).json(step);
  } catch (err) {
    next(err);
  }
});

testCases.post('/:id/clone', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const overrides = req.body && Object.keys(req.body).length > 0
      ? validateBody(req.body, cloneTestCaseSchema, { partial: true })
      : {};
    const cloned = await cloneTestCaseInDb(pool, id, overrides);
    res.status(201).json(cloned);
  } catch (err) {
    next(err);
  }
});

module.exports = { projectTestCases, requirementTestCases, testCases };
