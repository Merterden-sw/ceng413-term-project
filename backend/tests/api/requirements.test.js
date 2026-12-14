const {
  api, pool, resetDatabase, createProject, createEpic, createRequirement,
} = require('../helpers');

beforeEach(resetDatabase);
afterAll(() => pool.end());

async function setup() {
  const project = await createProject();
  const epic = await createEpic(project.id);
  return { project, epic };
}

describe('requirements', () => {
  test('numbers are per project: REQ-1, REQ-2 ...', async () => {
    const { project, epic } = await setup();
    const other = await createEpic(project.id, { title: 'Second epic' });
    const first = await createRequirement(epic.id);
    const second = await createRequirement(other.id);
    expect(first).toMatchObject({ key: 'REQ-1', epicTitle: 'Login', priority: 'medium' });
    expect(second.key).toBe('REQ-2');

    const otherProject = await createProject('Other');
    const otherEpic = await createEpic(otherProject.id);
    expect((await createRequirement(otherEpic.id)).key).toBe('REQ-1');
  });

  test('parallel creates never get the same number', async () => {
    const { project, epic } = await setup();
    await Promise.all(
      Array.from({ length: 8 }, (_, i) => createRequirement(epic.id, { title: `R${i}` })),
    );
    const list = await api().get(`/api/projects/${project.id}/requirements`);
    expect(list.body.map((r) => r.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  test('filter by epic, priority and search text', async () => {
    const { project, epic } = await setup();
    const other = await createEpic(project.id, { title: 'Other' });
    await createRequirement(epic.id, { title: 'Password reset', priority: 'high' });
    await createRequirement(epic.id, { title: 'Remember me', priority: 'low' });
    await createRequirement(other.id, { title: 'Export PDF', description: 'password protected' });

    const base = `/api/projects/${project.id}/requirements`;
    const titles = async (qs) => (await api().get(base + qs)).body.map((r) => r.title);

    expect(await titles(`?epicId=${epic.id}`)).toEqual(['Password reset', 'Remember me']);
    expect(await titles('?priority=low')).toEqual(['Remember me']);
    expect(await titles('?search=password')).toEqual(['Password reset', 'Export PDF']);
    expect(await titles('?search=REQ-3')).toEqual(['Export PDF']);
  });

  test('detail includes acceptance criteria and linked test cases', async () => {
    const { project, epic } = await setup();
    const req = await createRequirement(epic.id);
    await api().post(`/api/requirements/${req.id}/acceptance-criteria`).send({ description: 'Shows an error' });
    // Rubina's API will create these; insert directly for now.
    await pool.query(
      "INSERT INTO test_cases (project_id, title) VALUES ($1, 'Login with valid user')",
      [project.id],
    );
    await pool.query('INSERT INTO requirement_test_cases (requirement_id, test_case_id) VALUES ($1, 1)', [req.id]);
    await pool.query("INSERT INTO test_steps (test_case_id, position, action) VALUES (1, 1, 'Open login page')");

    const res = await api().get(`/api/requirements/${req.id}`);
    expect(res.body).toMatchObject({
      key: 'REQ-1',
      acceptanceCriteriaCount: 1,
      testCaseCount: 1,
      status: 'waiting_for_tests',
    });
    expect(res.body.acceptanceCriteria.map((c) => c.description)).toEqual(['Shows an error']);
    expect(res.body.testCases).toEqual([
      { id: 1, title: 'Login with valid user', archivedAt: null, stepCount: 1 },
    ]);

    const list = await api().get(`/api/projects/${project.id}/requirements`);
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).toMatchObject({ id: req.id, status: 'waiting_for_tests' });

    const linked = await api().get(`/api/requirements/${req.id}/test-cases`);
    expect(linked.body).toHaveLength(1);
  });

  test('edit and move to another epic of the same project', async () => {
    const { project, epic } = await setup();
    const target = await createEpic(project.id, { title: 'Target' });
    const req = await createRequirement(epic.id);

    const res = await api().patch(`/api/requirements/${req.id}`).send({ title: 'Renamed', epicId: target.id });
    expect(res.body).toMatchObject({ title: 'Renamed', epicId: target.id, epicTitle: 'Target', key: 'REQ-1' });
  });

  test('cannot move to an epic of another project', async () => {
    const { epic } = await setup();
    const otherProject = await createProject('Other');
    const foreign = await createEpic(otherProject.id);
    const req = await createRequirement(epic.id);
    const res = await api().patch(`/api/requirements/${req.id}`).send({ epicId: foreign.id });
    expect(res.status).toBe(400);
  });

  test('archive and unarchive', async () => {
    const { project, epic } = await setup();
    const req = await createRequirement(epic.id);
    await api().post(`/api/requirements/${req.id}/archive`);
    expect((await api().get(`/api/projects/${project.id}/requirements`)).body).toHaveLength(0);
    expect((await api().get(`/api/projects/${project.id}/requirements?archived=true`)).body).toHaveLength(1);

    const back = await api().post(`/api/requirements/${req.id}/unarchive`);
    expect(back.body.archivedAt).toBeNull();
  });

  test('cannot unarchive while the epic is archived', async () => {
    const { epic } = await setup();
    const req = await createRequirement(epic.id);
    await api().post(`/api/epics/${epic.id}/archive`);
    expect((await api().post(`/api/requirements/${req.id}/unarchive`)).status).toBe(409);
  });

  test('cannot add a requirement to an archived epic', async () => {
    const { epic } = await setup();
    await api().post(`/api/epics/${epic.id}/archive`);
    expect((await api().post(`/api/epics/${epic.id}/requirements`).send({ title: 'X' })).status).toBe(409);
  });
});

describe('acceptance criteria', () => {
  test('added in order, editable, deletable', async () => {
    const { epic } = await setup();
    const req = await createRequirement(epic.id);
    const base = `/api/requirements/${req.id}/acceptance-criteria`;

    const a = await api().post(base).send({ description: 'First' });
    const b = await api().post(base).send({ description: 'Second' });
    expect([a.body.position, b.body.position]).toEqual([0, 1]);

    await api().patch(`/api/acceptance-criteria/${b.body.id}`).send({ position: 0 });
    await api().patch(`/api/acceptance-criteria/${a.body.id}`).send({ position: 1, description: 'First (edited)' });
    let list = await api().get(base);
    expect(list.body.map((c) => c.description)).toEqual(['Second', 'First (edited)']);

    expect((await api().delete(`/api/acceptance-criteria/${a.body.id}`)).status).toBe(204);
    list = await api().get(base);
    expect(list.body).toHaveLength(1);
    expect((await api().delete(`/api/acceptance-criteria/${a.body.id}`)).status).toBe(404);
  });

  test('description is required', async () => {
    const { epic } = await setup();
    const req = await createRequirement(epic.id);
    const res = await api().post(`/api/requirements/${req.id}/acceptance-criteria`).send({});
    expect(res.status).toBe(400);
  });
});

test('unknown route returns 404 JSON', async () => {
  const res = await api().get('/api/nothing-here');
  expect(res.status).toBe(404);
  expect(res.body.error.message).toMatch('Route not found');
});
