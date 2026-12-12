// Health endpoint for VibeHub / Kubernetes probes (course rule, week 7).
//   GET /health      -> 200 when the app AND the database work, 503 otherwise
//   GET /health/live -> 200 while the process is running (no database check)
const express = require('express');
const { query } = require('../db');

const router = express.Router();

router.get('/live', (req, res) => {
  res.json({ status: 'ok' });
});

router.get('/', async (req, res) => {
  try {
    await query('SELECT 1');
    res.json({ status: 'ok', database: 'up', uptimeSeconds: Math.round(process.uptime()) });
  } catch (err) {
    res.status(503).json({ status: 'error', database: 'down' });
  }
});

module.exports = router;
