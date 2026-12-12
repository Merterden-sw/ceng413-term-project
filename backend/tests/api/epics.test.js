const {
  api, pool, resetDatabase, createProject, createEpic, createRequirement,
} = require('../helpers');

beforeEach(resetDatabase);
afterAll(() => pool.end());

describe('epics', () => {
  test('create with default priority and list sorted by priority', async () => {
    const project = await createProject();
    const low = await api().post(`/api/projects/${project.id}/epics`).send({ title: 'Reports', priority: 'low' });
    const medium = await api().post(`/api/projects/${project.id}/epics`).send({ title: 'Profile' });
    await createEpic(project.id, { title: 'Payments', priority: 'critical' });

    expect(low.status).toBe(201);
    expect(medium.body.priority).toBe('medium');

    const list = await api().get(`/api/projects/${project.id}/epics`);
    expect(list.body.map((e) => e.title)).toEqual(['Payments', 'Profile', 'Reports']);
  });

  test('filter by priority', async () => {
    const project = await createProject();
    await createEpic(project.id, { title: 'A', priority: 'high' });
    await createEpic(project.id, { title: 'B', priority: 'low' });
    const res = await api().get(`/api/projects/${project.id}/epics?priority=low`);
    expect(res.body.map((e) => e.title)).toEqual(['B']);
    expect((await api().get(`/api/projects/${project.id}/epics?priority=urgent`)).status).toBe(400);
  });

  test('rejects an unknown priority', async () => {
    const project = await createProject();
    const res = await api().post(`/api/projects/${project.id}/epics`).send({ title: 'X', priority: 'urgent' });
    expect(res.status).toBe(400);
  });

  test('cannot add an epic to a missing or archived project', async () => {
    expect((await api().post('/api/projects/5/epics').send({ title: 'X' })).status).toBe(404);
    const project = await createProject();
    await api().post(`/api/projects/${project.id}/archive`);
    expect((await api().post(`/api/projects/${project.id}/epics`).send({ title: 'X' })).status).toBe(409);
  });

  test('edit an epic', async () => {
    const project = await createProject();
    const epic = await createEpic(project.id);
    const res = await api().patch(`/api/epics/${epic.id}`).send({ priority: 'low', description: 'd' });
    expect(res.body).toMatchObject({ title: 'Login', priority: 'low', description: 'd' });
  });

  test('archiving an epic archives its requirements, unarchive restores them', async () => {
    const project = await createProject();
    const epic = await createEpic(project.id);
    const kept = await createRequirement(epic.id, { title: 'Archived earlier' });
    await createRequirement(epic.id, { title: 'Goes with the epic' });
    await api().post(`/api/requirements/${kept.id}/archive`);

    await api().post(`/api/epics/${epic.id}/archive`);
    let active = await api().get(`/api/projects/${project.id}/requirements`);
    expect(active.body).toHaveLength(0);
    expect((await api().post(`/api/epics/${epic.id}/archive`)).status).toBe(409);

    const back = await api().post(`/api/epics/${epic.id}/unarchive`);
    expect(back.body).toMatchObject({ archivedAt: null, requirementCount: 1 });
    active = await api().get(`/api/projects/${project.id}/requirements`);
    // The requirement archived on its own stays archived.
    expect(active.body.map((r) => r.title)).toEqual(['Goes with the epic']);
  });

  test('project counts include active epics and requirements', async () => {
    const project = await createProject();
    const epic = await createEpic(project.id);
    await createRequirement(epic.id);
    const res = await api().get(`/api/projects/${project.id}`);
    expect(res.body).toMatchObject({ epicCount: 1, requirementCount: 1 });
  });
});
