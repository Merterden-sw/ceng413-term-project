const { notFound, badRequest } = require('../utils/errors');
const { findProject } = require('./lookups');
const { findSprint } = require('./sprints');
const { findTestCase, listTestSteps } = require('./testCases');
const { deriveTestRunStatus, deriveRequirementStatus } = require('./statusCalculator');
const { logActivity } = require('./activity');

const RESULT_STATUSES = ['not_run', 'passed', 'failed', 'blocked'];

async function computeRunSummary(db, testRunId) {
  const { rows: runRows } = await db.query(
    `SELECT tr.*, tc.project_id, tc.title AS test_case_title
     FROM test_runs tr
     JOIN test_cases tc ON tc.id = tr.test_case_id
     WHERE tr.id = $1`,
    [testRunId],
  );
  if (runRows.length === 0) throw notFound('Test run');
  const run = runRows[0];

  const { rows: stepResults } = await db.query(
    `SELECT ts.id AS test_step_id,
            ts.position,
            ts.action,
            ts.expected_result,
            COALESCE(tsr.status, 'not_run') AS status,
            COALESCE(tsr.actual_result, '') AS actual_result,
            tsr.evidence_path,
            tsr.updated_at
     FROM test_steps ts
     LEFT JOIN test_step_results tsr
       ON tsr.test_step_id = ts.id AND tsr.test_run_id = $1
     WHERE ts.test_case_id = $2
     ORDER BY ts.position ASC, ts.id ASC`,
    [testRunId, run.test_case_id],
  );

  const derivedStatus = deriveTestRunStatus(stepResults);
  return {
    ...run,
    derived_status: derivedStatus,
    step_results: stepResults,
  };
}

async function getLatestTestCaseStatus(db, testCaseId) {
  const { rows: runRows } = await db.query(
    `SELECT id
     FROM test_runs
     WHERE test_case_id = $1
     ORDER BY started_at DESC, id DESC
     LIMIT 1`,
    [testCaseId],
  );
  if (runRows.length === 0) {
    return { run_id: null, status: 'not_run' };
  }

  const { rows: stepRows } = await db.query(
    `SELECT ts.id AS test_step_id,
            COALESCE(tsr.status, 'not_run') AS status
     FROM test_steps ts
     LEFT JOIN test_step_results tsr
       ON tsr.test_step_id = ts.id AND tsr.test_run_id = $1
     WHERE ts.test_case_id = $2`,
    [runRows[0].id, testCaseId],
  );

  return {
    run_id: runRows[0].id,
    status: deriveTestRunStatus(stepRows),
  };
}

async function computeRequirementDerivedStatus(db, requirementId) {
  const { rows: linkedCases } = await db.query(
    `SELECT rtc.test_case_id
     FROM requirement_test_cases rtc
     JOIN test_cases tc ON tc.id = rtc.test_case_id
     WHERE rtc.requirement_id = $1 AND tc.archived_at IS NULL
     ORDER BY rtc.test_case_id ASC`,
    [requirementId],
  );

  if (linkedCases.length === 0) {
    return {
      requirement_id: requirementId,
      derived_status: 'waiting_for_tests',
      test_cases: [],
    };
  }

  const testCasesWithStatus = [];
  for (const row of linkedCases) {
    const latest = await getLatestTestCaseStatus(db, row.test_case_id);
    testCasesWithStatus.push({
      test_case_id: row.test_case_id,
      latest_run_id: latest.run_id,
      status: latest.status,
    });
  }

  const derivedStatus = deriveRequirementStatus(
    testCasesWithStatus.map((tc) => tc.status),
  );

  return {
    requirement_id: requirementId,
    derived_status: derivedStatus,
    test_cases: testCasesWithStatus,
  };
}

async function createTestRunInDb(pool, testCaseId, { sprint_id = null, executed_by = '' } = {}) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const testCase = await findTestCase(client, testCaseId);

    if (sprint_id !== null && sprint_id !== undefined) {
      const sprint = await findSprint(client, sprint_id);
      if (sprint.project_id !== testCase.project_id) {
        throw badRequest('Sprint and test case must belong to the same project');
      }
    }

    const { rows: runRows } = await client.query(
      `INSERT INTO test_runs (test_case_id, sprint_id, executed_by)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [testCaseId, sprint_id ?? null, executed_by ?? ''],
    );
    const run = runRows[0];

    const steps = await listTestSteps(client, testCaseId);
    for (const step of steps) {
      await client.query(
        `INSERT INTO test_step_results (test_run_id, test_step_id, status, actual_result)
         VALUES ($1, $2, 'not_run', '')`,
        [run.id, step.id],
      );
    }

    await logActivity(client, {
      projectId: testCase.project_id,
      entityType: 'test_run',
      entityId: run.id,
      action: 'created',
      details: { testCaseId, sprintId: sprint_id ?? null },
    });

    await client.query('COMMIT');
    return computeRunSummary(pool, run.id);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function recordStepResultInDb(
  pool,
  testRunId,
  testStepId,
  { status, actual_result = '', evidence_path = null },
) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: runRows } = await client.query(
      `SELECT tr.*, tc.project_id
       FROM test_runs tr
       JOIN test_cases tc ON tc.id = tr.test_case_id
       WHERE tr.id = $1`,
      [testRunId],
    );
    if (runRows.length === 0) throw notFound('Test run');
    const run = runRows[0];

    const { rows: stepRows } = await client.query(
      'SELECT * FROM test_steps WHERE id = $1 AND test_case_id = $2',
      [testStepId, run.test_case_id],
    );
    if (stepRows.length === 0) {
      throw badRequest('Test step does not belong to this test run test case');
    }

    await client.query(
      `INSERT INTO test_step_results (test_run_id, test_step_id, status, actual_result, evidence_path, updated_at)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (test_run_id, test_step_id)
       DO UPDATE SET
         status = EXCLUDED.status,
         actual_result = EXCLUDED.actual_result,
         evidence_path = EXCLUDED.evidence_path,
         updated_at = now()`,
      [testRunId, testStepId, status, actual_result, evidence_path],
    );

    const summary = await computeRunSummary(client, testRunId);
    const isTerminal =
      summary.derived_status === 'passed' || summary.derived_status === 'failed';

    await client.query(
      `UPDATE test_runs
       SET finished_at = CASE WHEN $2 THEN COALESCE(finished_at, now()) ELSE NULL END
       WHERE id = $1`,
      [testRunId, isTerminal],
    );

    const { rows: linkedReqs } = await client.query(
      'SELECT requirement_id FROM requirement_test_cases WHERE test_case_id = $1',
      [run.test_case_id],
    );

    const updatedRequirements = [];
    for (const row of linkedReqs) {
      const reqStatus = await computeRequirementDerivedStatus(client, row.requirement_id);
      updatedRequirements.push(reqStatus);
    }

    await logActivity(client, {
      projectId: run.project_id,
      entityType: 'test_run',
      entityId: testRunId,
      action: 'result_set',
      details: {
        testCaseId: run.test_case_id,
        testStepId,
        stepStatus: status,
        runStatus: summary.derived_status,
        requirements: updatedRequirements.map((r) => ({
          id: r.requirement_id,
          status: r.derived_status,
        })),
      },
    });

    await client.query('COMMIT');
    const refreshedRun = await computeRunSummary(pool, testRunId);
    return {
      run: refreshedRun,
      requirements: updatedRequirements,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function recordStepResultsInDb(pool, testRunId, results) {
  if (!Array.isArray(results) || results.length === 0) {
    throw badRequest('results must be a non-empty array');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: runRows } = await client.query(
      `SELECT tr.*, tc.project_id
       FROM test_runs tr
       JOIN test_cases tc ON tc.id = tr.test_case_id
       WHERE tr.id = $1`,
      [testRunId],
    );
    if (runRows.length === 0) throw notFound('Test run');
    const run = runRows[0];

    const validSteps = await listTestSteps(client, run.test_case_id);
    const validStepIds = new Set(validSteps.map((s) => Number(s.id)));

    const appliedSteps = [];
    for (const item of results) {
      const rawStepId = item.testStepId ?? item.test_step_id;
      const stepId = Number(rawStepId);
      if (!Number.isInteger(stepId) || stepId <= 0 || !validStepIds.has(stepId)) {
        throw badRequest('Test step does not belong to this test run test case');
      }

      const status = item.status;
      if (!RESULT_STATUSES.includes(status)) {
        throw badRequest(`Invalid step status: ${status}`);
      }

      const actualResult = item.actualResult ?? item.actual_result ?? '';
      const evidencePath = item.evidencePath ?? item.evidence_path ?? null;

      await client.query(
        `INSERT INTO test_step_results (test_run_id, test_step_id, status, actual_result, evidence_path, updated_at)
         VALUES ($1, $2, $3, $4, $5, now())
         ON CONFLICT (test_run_id, test_step_id)
         DO UPDATE SET
           status = EXCLUDED.status,
           actual_result = EXCLUDED.actual_result,
           evidence_path = EXCLUDED.evidence_path,
           updated_at = now()`,
        [testRunId, stepId, status, String(actualResult), evidencePath],
      );

      appliedSteps.push({ testStepId: stepId, status });
    }

    const summary = await computeRunSummary(client, testRunId);
    const isTerminal =
      summary.derived_status === 'passed' || summary.derived_status === 'failed';

    await client.query(
      `UPDATE test_runs
       SET finished_at = CASE WHEN $2 THEN COALESCE(finished_at, now()) ELSE NULL END
       WHERE id = $1`,
      [testRunId, isTerminal],
    );

    const { rows: linkedReqs } = await client.query(
      'SELECT requirement_id FROM requirement_test_cases WHERE test_case_id = $1',
      [run.test_case_id],
    );

    const updatedRequirements = [];
    for (const row of linkedReqs) {
      const reqStatus = await computeRequirementDerivedStatus(client, row.requirement_id);
      updatedRequirements.push(reqStatus);
    }

    await logActivity(client, {
      projectId: run.project_id,
      entityType: 'test_run',
      entityId: testRunId,
      action: 'results_saved',
      details: {
        testCaseId: run.test_case_id,
        steps: appliedSteps,
        runStatus: summary.derived_status,
        requirements: updatedRequirements.map((r) => ({
          id: r.requirement_id,
          status: r.derived_status,
        })),
      },
    });

    await client.query('COMMIT');
    const refreshedRun = await computeRunSummary(pool, testRunId);
    return {
      run: refreshedRun,
      requirements: updatedRequirements,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getSprintBoard(db, sprintId) {
  const sprint = await findSprint(db, sprintId);

  const { rows: reqRows } = await db.query(
    `SELECT r.*, e.title AS epic_title
     FROM sprint_requirements sr
     JOIN requirements r ON r.id = sr.requirement_id
     LEFT JOIN epics e ON e.id = r.epic_id
     WHERE sr.sprint_id = $1
     ORDER BY r.number ASC, r.id ASC`,
    [sprintId],
  );

  const columns = {
    waiting_for_tests: [],
    failed: [],
    verified: [],
  };

  const requirements = [];
  for (const req of reqRows) {
    const statusInfo = await computeRequirementDerivedStatus(db, req.id);
    const epicTitle = req.epic_title ?? '';
    const key = req.key ?? (req.number ? `REQ-${req.number}` : `REQ-${req.id}`);
    const card = {
      ...req,
      key,
      epicTitle,
      epic_title: epicTitle,
      status: statusInfo.derived_status,
      derived_status: statusInfo.derived_status,
      test_cases: statusInfo.test_cases,
    };
    requirements.push(card);
    columns[statusInfo.derived_status].push(card);
  }

  return {
    sprint,
    columns,
    items: requirements,
    requirements,
  };
}

function mapHistoryRow(row) {
  return {
    ...row,
    entityType: row.entity_type,
    entityId: row.entity_id,
    createdAt: row.created_at,
  };
}

async function listProjectHistory(db, projectId, { entityType, limit = 50 } = {}) {
  await findProject(db, projectId);
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);

  if (entityType) {
    const { rows } = await db.query(
      `SELECT *
       FROM activity_log
       WHERE project_id = $1 AND entity_type = $2
       ORDER BY created_at DESC, id DESC
       LIMIT $3`,
      [projectId, entityType, safeLimit],
    );
    return rows.map(mapHistoryRow);
  }

  const { rows } = await db.query(
    `SELECT *
     FROM activity_log
     WHERE project_id = $1
     ORDER BY created_at DESC, id DESC
     LIMIT $2`,
    [projectId, safeLimit],
  );
  return rows.map(mapHistoryRow);
}

module.exports = {
  RESULT_STATUSES,
  computeRunSummary,
  getLatestTestCaseStatus,
  computeRequirementDerivedStatus,
  createTestRunInDb,
  recordStepResultInDb,
  recordStepResultsInDb,
  getSprintBoard,
  listProjectHistory,
};