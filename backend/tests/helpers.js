// Shared test helpers.
const request = require('supertest');
const { createApp } = require('../src/app');
const { pool } = require('../src/db');

const app = createApp();
const api = () => request(app);

// Empty every table between tests so each test starts clean.
async function resetDatabase() {
  await pool.query(`
    TRUNCATE projects, epics, requirements, acceptance_criteria, activity_log,
      test_cases, requirement_test_cases, test_steps, sprints, sprint_requirements,
      test_runs, test_step_results
    RESTART IDENTITY CASCADE`);
}

async function createProject(name = 'Demo project') {
  const res = await api().post('/api/projects').send({ name, description: 'for tests' });
  return res.body;
}

async function createEpic(projectId, body = {}) {
  const res = await api()
    .post(`/api/projects/${projectId}/epics`)
    .send({ title: 'Login', priority: 'high', ...body });
  return res.body;
}

async function createRequirement(epicId, body = {}) {
  const res = await api()
    .post(`/api/epics/${epicId}/requirements`)
    .send({ title: 'User can log in', ...body });
  return res.body;
}

module.exports = { api, pool, resetDatabase, createProject, createEpic, createRequirement };
