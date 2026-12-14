const request = require('supertest');
const { createApp } = require('../../src/app');
const { resetDatabase, pool } = require('../helpers');

const app = createApp();

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await pool.end();
});

describe('Rubina workflow: test cases, steps, sprints, execution, board and history', () => {
  test('full traceability flow: requirement -> test case -> steps -> sprint -> execution -> derived status -> board & history', async () => {
    const projectRes = await request(app)
      .post('/api/projects')
      .send({ name: 'ReqTrack Core', description: 'End-to-end flow' })
      .expect(201);
    const projectId = projectRes.body.id;

    const epicRes = await request(app)
      .post(`/api/projects/${projectId}/epics`)
      .send({ title: 'Auth & Tracking', priority: 'high' })
      .expect(201);
    const epicId = epicRes.body.id;

    const reqRes = await request(app)
      .post(`/api/epics/${epicId}/requirements`)
      .send({ title: 'User can log in', priority: 'high' })
      .expect(201);
    const requirementId = reqRes.body.id;

    const tcRes = await request(app)
      .post(`/api/projects/${projectId}/test-cases`)
      .send({ title: 'Valid login test', preconditions: 'User exists' })
      .expect(201);
    const testCaseId = tcRes.body.id;

    const step1Res = await request(app)
      .post(`/api/test-cases/${testCaseId}/steps`)
      .send({ action: 'Open login page', expected_result: 'Form is shown' })
      .expect(201);
    const step2Res = await request(app)
      .post(`/api/test-cases/${testCaseId}/steps`)
      .send({ action: 'Submit valid credentials', expected_result: 'Dashboard opens' })
      .expect(201);

    expect(step1Res.body.position).toBe(1);
    expect(step2Res.body.position).toBe(2);

    await request(app)
      .post(`/api/test-cases/${testCaseId}/requirements`)
      .send({ requirement_id: requirementId })
      .expect(201);

    const testCaseList = await request(app)
      .get(`/api/projects/${projectId}/test-cases`)
      .expect(200);
    expect(testCaseList.body[0]).toMatchObject({
      id: testCaseId,
      step_count: 2,
      requirement_count: 1,
    });

    const sprintRes = await request(app)
      .post(`/api/projects/${projectId}/sprints`)
      .send({ name: 'Sprint 1', goal: 'Verify login flow', status: 'active' })
      .expect(201);
    const sprintId = sprintRes.body.id;

    await request(app)
      .post(`/api/sprints/${sprintId}/requirements`)
      .send({ requirement_id: requirementId })
      .expect(201);

    const sprintList = await request(app)
      .get(`/api/projects/${projectId}/sprints`)
      .expect(200);
    expect(sprintList.body[0]).toMatchObject({
      id: sprintId,
      requirement_count: 1,
    });

    // Before execution, requirement should be waiting_for_tests on the board
    let boardRes = await request(app)
      .get(`/api/sprints/${sprintId}/board`)
      .expect(200);
    expect(boardRes.body.columns.waiting_for_tests).toHaveLength(1);
    expect(boardRes.body.columns.waiting_for_tests[0].id).toBe(requirementId);

    // Start run and fail step 2 -> requirement becomes failed
    const runRes = await request(app)
      .post(`/api/test-cases/${testCaseId}/runs`)
      .send({ sprint_id: sprintId, executed_by: 'Rubina' })
      .expect(201);
    const runId = runRes.body.id;

    await request(app)
      .put(`/api/test-runs/${runId}/steps/${step1Res.body.id}/result`)
      .send({ status: 'passed', actual_result: 'Form rendered' })
      .expect(200);

    const failStepRes = await request(app)
      .put(`/api/test-runs/${runId}/steps/${step2Res.body.id}/result`)
      .send({ status: 'failed', actual_result: '500 error' })
      .expect(200);

    expect(failStepRes.body.run.derived_status).toBe('failed');
    expect(failStepRes.body.requirements[0].derived_status).toBe('failed');
    const failedRequirement = await request(app)
      .get(`/api/requirements/${requirementId}`)
      .expect(200);
    expect(failedRequirement.body.status).toBe('failed');

    boardRes = await request(app)
      .get(`/api/sprints/${sprintId}/board`)
      .expect(200);
    expect(boardRes.body.columns.failed).toHaveLength(1);
    expect(boardRes.body.columns.failed[0].derived_status).toBe('failed');

    // Fix step 2 to passed -> requirement becomes verified
    const passStepRes = await request(app)
      .put(`/api/test-runs/${runId}/steps/${step2Res.body.id}/result`)
      .send({ status: 'passed', actual_result: 'Redirected to dashboard' })
      .expect(200);

    expect(passStepRes.body.run.derived_status).toBe('passed');
    expect(passStepRes.body.requirements[0].derived_status).toBe('verified');
    const verifiedRequirement = await request(app)
      .get(`/api/requirements/${requirementId}`)
      .expect(200);
    expect(verifiedRequirement.body.status).toBe('verified');

    boardRes = await request(app)
      .get(`/api/sprints/${sprintId}/board`)
      .expect(200);
    expect(boardRes.body.columns.verified).toHaveLength(1);

    // Clone test case with steps & linked requirements
    const cloneRes = await request(app)
      .post(`/api/test-cases/${testCaseId}/clone`)
      .send({ title: 'Valid login test (Regression)' })
      .expect(201);
    expect(cloneRes.body.steps).toHaveLength(2);
    expect(cloneRes.body.requirementIds).toContain(requirementId);

    // History endpoint returns recorded activity
    const historyRes = await request(app)
      .get(`/api/projects/${projectId}/history`)
      .expect(200);
    expect(Array.isArray(historyRes.body)).toBe(true);
    expect(historyRes.body.length).toBeGreaterThan(0);

    // Remove requirement from sprint
    await request(app)
      .delete(`/api/sprints/${sprintId}/requirements/${requirementId}`)
      .expect(200);

    const sprintDetail = await request(app)
      .get(`/api/sprints/${sprintId}`)
      .expect(200);
    expect(sprintDetail.body.requirements).toHaveLength(0);
  });
});
