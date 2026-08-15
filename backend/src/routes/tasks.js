const express = require('express');
const db = require('../db');
const { tasksByPriority } = require('../queries');

const router = express.Router();

const VALID_PRIORITIES = ['Low', 'Medium', 'High'];

function isBlank(str) {
  return typeof str !== 'string' || str.trim().length === 0;
}

// GET /api/tasks/by-priority?board_id=1&priority=High
// The "tasks with a given priority, newest first" query from the assignment.
router.get('/by-priority', (req, res) => {
  const { board_id, priority } = req.query;

  if (!board_id || !priority) {
    return res.status(400).json({ error: 'board_id and priority are required query params' });
  }
  if (!VALID_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `priority must be one of ${VALID_PRIORITIES.join(', ')}` });
  }

  res.json(tasksByPriority(board_id, priority));
});

// POST /api/tasks
// Creates a task. Title is required and validated here on the backend
// (not just in the React form) — an empty/whitespace-only title is rejected.
router.post('/', (req, res) => {
  const { column_id, title, description, priority } = req.body;

  if (!column_id) {
    return res.status(400).json({ error: 'column_id is required' });
  }
  if (isBlank(title)) {
    return res.status(400).json({ error: 'Title is required' });
  }
  const finalPriority = priority || 'Medium';
  if (!VALID_PRIORITIES.includes(finalPriority)) {
    return res.status(400).json({ error: `priority must be one of ${VALID_PRIORITIES.join(', ')}` });
  }

  const column = db.prepare('SELECT id FROM columns WHERE id = ?').get(column_id);
  if (!column) {
    return res.status(400).json({ error: 'column_id does not refer to an existing column' });
  }

  try {
    const result = db
      .prepare('INSERT INTO tasks (column_id, title, description, priority) VALUES (?, ?, ?, ?)')
      .run(column_id, title.trim(), description || null, finalPriority);

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// PUT /api/tasks/:id
// Edits title/description/priority. Same title validation as create.
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { title, description, priority } = req.body;

  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Task not found' });
  }

  if (title !== undefined && isBlank(title)) {
    return res.status(400).json({ error: 'Title cannot be empty' });
  }
  if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `priority must be one of ${VALID_PRIORITIES.join(', ')}` });
  }

  const updated = {
    title: title !== undefined ? title.trim() : existing.title,
    description: description !== undefined ? description : existing.description,
    priority: priority !== undefined ? priority : existing.priority,
  };

  db.prepare('UPDATE tasks SET title = ?, description = ?, priority = ? WHERE id = ?').run(
    updated.title,
    updated.description,
    updated.priority,
    id
  );

  res.json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(id));
});

// PATCH /api/tasks/:id/move
// Moves a task to a different column (i.e. changes its status).
router.patch('/:id/move', (req, res) => {
  const { id } = req.params;
  const { column_id } = req.body;

  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Task not found' });
  }
  if (!column_id) {
    return res.status(400).json({ error: 'column_id is required' });
  }
  const column = db.prepare('SELECT id FROM columns WHERE id = ?').get(column_id);
  if (!column) {
    return res.status(400).json({ error: 'column_id does not refer to an existing column' });
  }

  db.prepare('UPDATE tasks SET column_id = ? WHERE id = ?').run(column_id, id);
  res.json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(id));
});

// DELETE /api/tasks/:id
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Task not found' });
  }
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  res.status(204).send();
});

module.exports = router;
