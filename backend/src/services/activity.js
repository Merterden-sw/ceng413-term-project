// Writes one line to the activity_log table (used for the History screen).
// Pass the transaction client so the log line is saved together with the change.
async function logActivity(client, { projectId, entityType, entityId, action, details = {} }) {
  await client.query(
    `INSERT INTO activity_log (project_id, entity_type, entity_id, action, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [projectId, entityType, entityId, action, JSON.stringify(details)],
  );
}

module.exports = { logActivity };
