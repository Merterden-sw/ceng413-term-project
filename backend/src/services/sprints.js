const { notFound, badRequest, conflict } = require('../utils/errors');
const { findProject, findRequirement, ensureActive } = require('./lookups');
const { logActivity } = require('./activity');

const SPRINT_STATUSES = ['planned', 'active', 'completed'];

async function findSprint(db, id, { lock = false } = {}) {
  const { rows } = await db.query(
    `SELECT * FROM sprints WHERE id = $1 ${lock ? 'FOR UPDATE' : ''}`,
    [id],
  );
  if (rows.length === 0) throw notFound('Sprint');
  return rows[0];
}

function validateDateRange(startDate, endDate) {
  if (startDate && endDate && String(endDate) < String(startDate)) {
    throw badRequest('end_date must be greater than or equal to start_date');
  }
}

async function listProjectSprints(db, projectId) {
  await findProject(db, projectId);
  const { rows } = await db.query(
    `SELECT s.*,
            (SELECT COUNT(*)::int FROM sprint_requirements sr WHERE sr.sprint_id = s.id) AS requirement_count
     FROM sprints s
     WHERE s.project_id = $1
     ORDER BY s.id DESC`,
    [projectId],
  );
  return rows;
}

async function createSprintInDb(pool, projectId, data) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const project = await findProject(client, projectId);
    ensureActive(project, 'Project');

    validateDateRange(data.start_date, data.end_date);

    const { rows } = await client.query(
      `INSERT INTO sprints (project_id, name, goal, status, start_date, end_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        projectId,
        data.name,
        data.goal ?? '',
        data.status ?? 'planned',
        data.start_date ?? null,
        data.end_date ?? null,
      ],
    );
    const created = rows[0];

    await logActivity(client, {
      projectId,
      entityType: 'sprint',
      entityId: created.id,
      action: 'created',
      details: { name: created.name, status: created.status },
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

async function updateSprintInDb(pool, sprintId, patch) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const current = await findSprint(client, sprintId, { lock: true });
    const project = await findProject(client, current.project_id);
    ensureActive(project, 'Project');

    const nextStart = Object.prototype.hasOwnProperty.call(patch, 'start_date')
      ? patch.start_date
      : current.start_date;
    const nextEnd = Object.prototype.hasOwnProperty.call(patch, 'end_date')
      ? patch.end_date
      : current.end_date;

    validateDateRange(nextStart, nextEnd);

    const nextName = patch.name ?? current.name;
    const nextGoal = patch.goal ?? current.goal;
    const nextStatus = patch.status ?? current.status;

    const { rows } = await client.query(
      `UPDATE sprints
       SET name = $1,
           goal = $2,
           status = $3,
           start_date = $4,
           end_date = $5,
           updated_at = now()
       WHERE id = $6
       RETURNING *`,
      [nextName, nextGoal, nextStatus, nextStart, nextEnd, sprintId],
    );
    const updated = rows[0];

    await logActivity(client, {
      projectId: current.project_id,
      entityType: 'sprint',
      entityId: sprintId,
      action: 'updated',
      details: { status: updated.status, name: updated.name },
    });

    await client.query('COMMIT');
    return updated;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function listSprintRequirements(db, sprintId) {
  await findSprint(db, sprintId);
  const { rows } = await db.query(
    `SELECT r.*, sr.added_at
     FROM sprint_requirements sr
     JOIN requirements r ON r.id = sr.requirement_id
     WHERE sr.sprint_id = $1
     ORDER BY r.number ASC, r.id ASC`,
    [sprintId],
  );
  return rows;
}

async function addRequirementToSprintInDb(pool, sprintId, requirementId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const sprint = await findSprint(client, sprintId);
    const project = await findProject(client, sprint.project_id);
    ensureActive(project, 'Project');

    const requirement = await findRequirement(client, requirementId);
    ensureActive(requirement, 'Requirement');

    if (sprint.project_id !== requirement.project_id) {
      throw badRequest('Sprint and requirement must belong to the same project');
    }

    await client.query(
      `INSERT INTO sprint_requirements (sprint_id, requirement_id)
       VALUES ($1, $2)
       ON CONFLICT (sprint_id, requirement_id) DO NOTHING`,
      [sprintId, requirementId],
    );

    await logActivity(client, {
      projectId: sprint.project_id,
      entityType: 'sprint',
      entityId: sprintId,
      action: 'requirement_added',
      details: { requirementId },
    });

    await client.query('COMMIT');
    return { sprintId, requirementId };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function removeRequirementFromSprintInDb(pool, sprintId, requirementId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const sprint = await findSprint(client, sprintId);

    const { rowCount } = await client.query(
      `DELETE FROM sprint_requirements
       WHERE sprint_id = $1 AND requirement_id = $2`,
      [sprintId, requirementId],
    );
    if (rowCount === 0) {
      throw notFound('Sprint requirement');
    }

    await logActivity(client, {
      projectId: sprint.project_id,
      entityType: 'sprint',
      entityId: sprintId,
      action: 'requirement_removed',
      details: { requirementId },
    });

    await client.query('COMMIT');
    return { sprintId, requirementId, removed: true };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  SPRINT_STATUSES,
  findSprint,
  listProjectSprints,
  createSprintInDb,
  updateSprintInDb,
  listSprintRequirements,
  addRequirementToSprintInDb,
  removeRequirementFromSprintInDb,
};
