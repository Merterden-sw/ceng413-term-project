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

describe('Edge cases and validation rules', () => {
  test('rejects invalid sprint date ranges and invalid status values with 400', async () => {
    const projectRes = await request(app)
      .post('/api/projects')
      .send({ name: 'Alpha', description: 'Project A' })
      .expect(201);
    const projectId = projectRes.body.id;

    await request(app)
      .post(`/api/projects/${projectId}/sprints`)
      .send({
        name: 'Bad Dates Sprint',
        start_date: '2026-12-20',
        end_date: '2026-12-10',
      })
      .expect(400);

    await request(app)
      .post(`/api/projects/${projectId}/sprints`)
      .send({
        name: 'Bad Status Sprint',
        status: 'cancelled',
      })
      .expect(400);
  });

  test('prevents cross-project linking between test cases, sprints, and requirements', async () => {
    const p1 = (
      await request(app).post('/api/projects').send({ name: 'Project 1' }).expect(201)
    ).body;
    const p2 = (
      await request(app).post('/api/projects').send({ name: 'Project 2' }).expect(201)
    ).body;

    const epic2 = (
      await request(app)
        .post(`/api/projects/${p2.id}/epics`)
        .send({ title: 'Epic 2', priority: 'medium' })
        .expect(201)
    ).body;

    const req2 = (
      await request(app)
        .post(`/api/epics/${epic2.id}/requirements`)
        .send({ title: 'Req in P2', priority: 'medium' })
        .expect(201)
    ).body;

    const tc1 = (
      await request(app)
        .post(`/api/projects/${p1.id}/test-cases`)
        .send({ title: 'TC in P1' })
        .expect(201)
    ).body;

    const sprint1 = (
      await request(app)
        .post(`/api/projects/${p1.id}/sprints`)
        .send({ name: 'Sprint in P1' })
        .expect(201)
    ).body;

    await request(app)
      .post(`/api/test-cases/${tc1.id}/requirements`)
      .send({ requirement_id: req2.id })
      .expect(400);

    await request(app)
      .post(`/api/sprints/${sprint1.id}/requirements`)
      .send({ requirement_id: req2.id })
      .expect(400);
  });

  test('returns 404 for non-existent resources and updates sprint lifecycle cleanly', async () => {
    await request(app).get('/api/test-cases/99999').expect(404);
    await request(app).get('/api/sprints/99999').expect(404);
    await request(app).get('/api/sprints/99999/board').expect(404);
    await request(app).get('/api/test-runs/99999').expect(404);

    const project = (
      await request(app).post('/api/projects').send({ name: 'Lifecycle' }).expect(201)
    ).body;

    const sprint = (
      await request(app)
        .post(`/api/projects/${project.id}/sprints`)
        .send({ name: 'Sprint 2', status: 'planned' })
        .expect(201)
    ).body;
    expect(sprint.status).toBe('planned');

    const activated = (
      await request(app)
        .patch(`/api/sprints/${sprint.id}`)
        .send({ status: 'active', goal: 'Complete all tests' })
        .expect(200)
    ).body;
    expect(activated.status).toBe('active');
    expect(activated.goal).toBe('Complete all tests');

    const completed = (
      await request(app)
        .patch(`/api/sprints/${sprint.id}`)
        .send({ status: 'completed' })
        .expect(200)
    ).body;
    expect(completed.status).toBe('completed');
  });
});