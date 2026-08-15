const express = require('express');
const db = require('../db');
const { taskCountPerColumn } = require('../queries');

const router = express.Router();

// GET /api/boards/:id
// Returns the board with its columns, each column carrying its tasks.
// Optional ?priority=High filters the tasks returned in each column
// (used by the frontend's priority filter) without hiding the columns.
router.get('/:id', (req, res) => {
  const boardId = req.params.id;
  const { priority } = req.query;

  const board = db.prepare('SELECT * FROM boards WHERE id = ?').get(boardId);
  if (!board) {
    return res.status(404).json({ error: 'Board not found' });
  }

  const columns = db
    .prepare('SELECT * FROM columns WHERE board_id = ? ORDER BY position ASC')
    .all(boardId);

  const taskStmt = priority
    ? db.prepare('SELECT * FROM tasks WHERE column_id = ? AND priority = ? ORDER BY created_at DESC')
    : db.prepare('SELECT * FROM tasks WHERE column_id = ? ORDER BY created_at DESC');

  const columnsWithTasks = columns.map((col) => ({
    ...col,
    tasks: priority ? taskStmt.all(col.id, priority) : taskStmt.all(col.id),
  }));

  res.json({ ...board, columns: columnsWithTasks });
});

// GET /api/boards/:id/stats
// The "count of tasks per column" query, exposed directly so it's easy
// to see it's a real DB query and not something computed in JS.
router.get('/:id/stats', (req, res) => {
  const boardId = req.params.id;
  const board = db.prepare('SELECT id FROM boards WHERE id = ?').get(boardId);
  if (!board) {
    return res.status(404).json({ error: 'Board not found' });
  }
  res.json(taskCountPerColumn(boardId));
});

module.exports = router;
