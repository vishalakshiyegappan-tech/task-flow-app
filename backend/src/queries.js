const db = require('./db');

// Query 1: count of tasks per column, for a given board.
// Uses a LEFT JOIN so columns with zero tasks still show up with count 0,
// and GROUP BY does the counting in the database rather than in JS.
function taskCountPerColumn(boardId) {
  const sql = `
    SELECT
      columns.id          AS column_id,
      columns.name        AS column_name,
      columns.position    AS position,
      COUNT(tasks.id)     AS task_count
    FROM columns
    LEFT JOIN tasks ON tasks.column_id = columns.id
    WHERE columns.board_id = ?
    GROUP BY columns.id
    ORDER BY columns.position ASC
  `;
  return db.prepare(sql).all(boardId);
}

// Query 2: tasks with a given priority, newest first, scoped to a board.
// Joins through columns to filter by board_id (tasks don't store board_id
// directly, since a task's board is derived from which column it's in).
function tasksByPriority(boardId, priority) {
  const sql = `
    SELECT
      tasks.id, tasks.title, tasks.description, tasks.priority,
      tasks.created_at, tasks.column_id
    FROM tasks
    JOIN columns ON columns.id = tasks.column_id
    WHERE columns.board_id = ? AND tasks.priority = ?
    ORDER BY tasks.created_at DESC, tasks.id DESC
  `;
  return db.prepare(sql).all(boardId, priority);
}

module.exports = { taskCountPerColumn, tasksByPriority };
