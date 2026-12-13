const express = require('express');
const { pool } = require('../db');
const { parseId } = require('../utils/validate');
const { getSprintBoard } = require('../services/executions');

const sprintBoard = express.Router({ mergeParams: true });

sprintBoard.get('/', async (req, res, next) => {
  try {
    const sprintId = parseId(req.params.sprintId, 'sprintId');
    const board = await getSprintBoard(pool, sprintId);
    res.json(board);
  } catch (err) {
    next(err);
  }
});

module.exports = { sprintBoard };