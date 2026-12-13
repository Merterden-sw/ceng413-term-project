const express = require('express');
const { pool } = require('../db');
const { validateBody, parseId } = require('../utils/validate');
const { badRequest } = require('../utils/errors');
const {
  RESULT_STATUSES,
  computeRunSummary,
  createTestRunInDb,
  recordStepResultInDb,
  recordStepResultsInDb,
} = require('../services/executions');

const createRunSchema = {
  sprint_id: { type: 'int', nullable: true, min: 1 },
  sprintId: { type: 'int', nullable: true, min: 1 },
  executed_by: { type: 'string', maxLength: 200 },
  executedBy: { type: 'string', maxLength: 200 },
};

const stepResultSchema = {
  status: { type: 'enum', values: RESULT_STATUSES, required: true },
  actual_result: { type: 'string', maxLength: 5000 },
  evidence_path: { type: 'string', nullable: true, maxLength: 1000 },
};

const testCaseRuns = express.Router({ mergeParams: true });

testCaseRuns.post('/', async (req, res, next) => {
  try {
    const testCaseId = parseId(req.params.testCaseId, 'testCaseId');
    const rawBody = req.body && Object.keys(req.body).length > 0
      ? validateBody(req.body, createRunSchema)
      : {};
    const body = {
      sprint_id: rawBody.sprint_id ?? rawBody.sprintId ?? null,
      executed_by: rawBody.executed_by ?? rawBody.executedBy ?? '',
    };
    const run = await createTestRunInDb(pool, testCaseId, body);
    res.status(201).json(run);
  } catch (err) {
    next(err);
  }
});

const testRuns = express.Router();

testRuns.get('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const summary = await computeRunSummary(pool, id);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

testRuns.put('/:id/results', async (req, res, next) => {
  try {
    const runId = parseId(req.params.id);
    const results = req.body?.results;
    if (!Array.isArray(results)) {
      throw badRequest('results array is required');
    }
    const output = await recordStepResultsInDb(pool, runId, results);
    res.json(output);
  } catch (err) {
    next(err);
  }
});

testRuns.put('/:id/steps/:stepId/result', async (req, res, next) => {
  try {
    const runId = parseId(req.params.id);
    const stepId = parseId(req.params.stepId, 'stepId');
    const payload = validateBody(req.body, stepResultSchema);
    const result = await recordStepResultInDb(pool, runId, stepId, payload);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = { testCaseRuns, testRuns };