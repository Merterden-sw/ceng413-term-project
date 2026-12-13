const { notFound, badRequest, conflict } = require('../utils/errors');
const { findProject, findRequirement, ensureActive } = require('./lookups');
const { logActivity } = require('./activity');

async function findTestCase(db, id, { lock = false } = {}) {
  const { rows } = await db.query(
    `SELECT * FROM test_cases WHERE id = $1 ${lock ? 'FOR UPDATE' : ''}`,
    [id],
  );
  if (rows.length === 0) throw notFound('Test case');
  return rows[0];
}

async function listTestSteps(db, testCaseId) {
  const { rows } = await db.query(
    `SELECT * FROM test_steps
     WHERE test_case_id = $1
     ORDER BY position ASC, id ASC`,
    [testCaseId],
  );
  return rows;
}

async function listLinkedRequirements(db, testCaseId) {
  const { rows } = await db.query(
    `SELECT r.*
     FROM requirement_test_cases rtc
     JOIN requirements r ON r.id = rtc.requirement_id
     WHERE rtc.test_case_id = $1
     ORDER BY r.number ASC, r.id ASC`,
    [testCaseId],
  );
  return rows;
}

async function createTestCaseInDb(pool, projectId, data) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const project = await findProject(client, projectId);
    ensureActive(project, 'Project');

    const { rows } = await client.query(
      `INSERT INTO test_cases (project_id, title, description, preconditions)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        projectId,
        data.title,
        data.description ?? '',
        data.preconditions ?? '',
      ],
    );
    const created = rows[0];

    await logActivity(client, {
      projectId,
      entityType: 'test_case',
      entityId: created.id,
      action: 'created',
      details: { title: created.title },
    });

    await client.query('COMMIT');
    return created;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function linkTestCaseToRequirementInDb(pool, testCaseId, requirementId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const testCase = await findTestCase(client, testCaseId);
    ensureActive(testCase, 'Test case');

    const requirement = await findRequirement(client, requirementId);
    ensureActive(requirement, 'Requirement');

    if (testCase.project_id !== requirement.project_id) {
      throw badRequest('Test case and requirement must belong to the same project');
    }

    await client.query(
      `INSERT INTO requirement_test_cases (requirement_id, test_case_id)
       VALUES ($1, $2)
       ON CONFLICT (requirement_id, test_case_id) DO NOTHING`,
      [requirementId, testCaseId],
    );

    await logActivity(client, {
      projectId: testCase.project_id,
      entityType: 'test_case',
      entityId: testCaseId,
      action: 'linked_requirement',
      details: { requirementId },
    });

    await client.query('COMMIT');
    return { testCaseId, requirementId };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function addTestStepInDb(pool, testCaseId, data) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const testCase = await findTestCase(client, testCaseId);
    ensureActive(testCase, 'Test case');

    let nextPosition = data.position;
    if (nextPosition === undefined) {
      const { rows } = await client.query(
        'SELECT COALESCE(MAX(position), 0) + 1 AS next_pos FROM test_steps WHERE test_case_id = $1',
        [testCaseId],
      );
      nextPosition = rows[0].next_pos;
    }

    const { rows } = await client.query(
      `INSERT INTO test_steps (test_case_id, position, action, expected_result)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [testCaseId, nextPosition, data.action, data.expected_result ?? ''],
    );
    const step = rows[0];

    await logActivity(client, {
      projectId: testCase.project_id,
      entityType: 'test_case',
      entityId: testCaseId,
      action: 'step_added',
      details: { stepId: step.id, position: step.position },
    });

    await client.query('COMMIT');
    return step;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function cloneTestCaseInDb(pool, testCaseId, overrides = {}) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const source = await findTestCase(client, testCaseId);
    ensureActive(source, 'Test case');

    const title = overrides.title ?? `${source.title} (Copy)`;
    const description = overrides.description ?? source.description;
    const preconditions = overrides.preconditions ?? source.preconditions;

    const { rows: tcRows } = await client.query(
      `INSERT INTO test_cases (project_id, title, description, preconditions)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [source.project_id, title, description, preconditions],
    );
    const cloned = tcRows[0];

    const steps = await listTestSteps(client, testCaseId);
    for (const step of steps) {
      await client.query(
        `INSERT INTO test_steps (test_case_id, position, action, expected_result)
         VALUES ($1, $2, $3, $4)`,
        [cloned.id, step.position, step.action, step.expected_result],
      );
    }

    const linkedReqs = await listLinkedRequirements(client, testCaseId);
    for (const req of linkedReqs) {
      await client.query(
        `INSERT INTO requirement_test_cases (requirement_id, test_case_id)
         VALUES ($1, $2)
         ON CONFLICT (requirement_id, test_case_id) DO NOTHING`,
        [req.id, cloned.id],
      );
    }

    await logActivity(client, {
      projectId: source.project_id,
      entityType: 'test_case',
      entityId: cloned.id,
      action: 'cloned',
      details: { sourceTestCaseId: testCaseId, title: cloned.title },
    });

    await client.query('COMMIT');
    return {
      ...cloned,
      steps: await listTestSteps(client, cloned.id),
      requirementIds: linkedReqs.map((r) => r.id),
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  findTestCase,
  listTestSteps,
  listLinkedRequirements,
  createTestCaseInDb,
  linkTestCaseToRequirementInDb,
  addTestStepInDb,
  cloneTestCaseInDb,
};