const { api, pool, resetDatabase, createProject } = require('../helpers');

beforeEach(resetDatabase);
afterAll(() => pool.end());

describe('health', () => {
  test('GET /health reports the database', async () => {
    const res = await api().get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'up' });
  });

  test('GET /health/live works without the database', async () => {
    const res = await api().get('/health/live');
    expect(res.status).toBe(200);
  });
});

describe('projects', () => {
  test('create, read and list', async () => {
    const created = await api().post('/api/projects').send({ name: ' ReqTrack ', description: 'Demo' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      id: 1, name: 'ReqTrack', description: 'Demo', archivedAt: null, epicCount: 0, requirementCount: 0,
    });

    const one = await api().get('/api/projects/1');
    expect(one.status).toBe(200);
    expect(one.body.name).toBe('ReqTrack');

    const list = await api().get('/api/projects');
    expect(list.body).toHaveLength(1);
  });

  test('validation errors return 400 with details', async () => {
    const res = await api().post('/api/projects').send({ description: 'no name' });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toContain('name is required');
  });

  test('invalid JSON returns 400', async () => {
    const res = await api()
      .post('/api/projects')
      .set('Content-Type', 'application/json')
      .send('{"name":');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Request body is not valid JSON');
  });

  test('edit only changes sent fields', async () => {
    await createProject('Old name');
    const res = await api().patch('/api/projects/1').send({ name: 'New name' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'New name', description: 'for tests' });
  });

  test('archive hides the project from the default list', async () => {
    await createProject('A');
    await createProject('B');
    const archived = await api().post('/api/projects/1/archive');
    expect(archived.body.archivedAt).not.toBeNull();

    expect((await api().get('/api/projects')).body.map((p) => p.name)).toEqual(['B']);
    expect((await api().get('/api/projects?archived=true')).body.map((p) => p.name)).toEqual(['A']);
    expect((await api().get('/api/projects?archived=all')).body).toHaveLength(2);

    const back = await api().post('/api/projects/1/unarchive');
    expect(back.body.archivedAt).toBeNull();
  });

  test('search filters by name', async () => {
    await createProject('Mobile app');
    await createProject('Web portal');
    const res = await api().get('/api/projects?search=web');
    expect(res.body.map((p) => p.name)).toEqual(['Web portal']);
  });

  test('missing project and bad id', async () => {
    expect((await api().get('/api/projects/99')).status).toBe(404);
    expect((await api().get('/api/projects/abc')).status).toBe(400);
  });

  test('changes are written to the activity log', async () => {
    await createProject('Logged');
    await api().patch('/api/projects/1').send({ description: 'changed' });
    const { rows } = await pool.query('SELECT action FROM activity_log ORDER BY id');
    expect(rows.map((r) => r.action)).toEqual(['created', 'updated']);
  });
});
