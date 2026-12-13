const express = require('express');
const { pool } = require('../db');
const { parseId } = require('../utils/validate');
const { listProjectHistory } = require('../services/executions');

const projectHistory = express.Router({ mergeParams: true });

projectHistory.get('/', async (req, res, next) => {
  try {
    const projectId = parseId(req.params.projectId, 'projectId');
    const entityType = typeof req.query.entity_type === 'string' && req.query.entity_type.trim()
      ? req.query.entity_type.trim()
      : undefined;
    const rows = await listProjectHistory(pool, projectId, {
      entityType,
      limit: req.query.limit,
    });
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

module.exports = { projectHistory };