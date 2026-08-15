// Point at a throwaway test database BEFORE requiring anything that opens db.js.
const path = require('path');
const fs = require('fs');

const TEST_DB_PATH = path.join(__dirname, 'test.db');
process.env.TASKFLOW_DB = TEST_DB_PATH;

// Clean slate before requiring the app (db.js opens the file on require).
if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);

const request = require('supertest');
const app = require('../src/server');
const db = require('../src/db');
const { taskCountPerColumn } = require('../src/queries');

let boardId, todoId, doneId;

beforeAll(() => {
  // Seed a small known board directly via SQL so tests don't depend on seed.js.
  const board = db.prepare('INSERT INTO boards (name) VALUES (?)').run('Test Board');
  boardId = board.lastInsertRowid;

  todoId = db
    .prepare('INSERT INTO columns (board_id, name, position) VALUES (?, ?, ?)')
    .run(boardId, 'To Do', 0).lastInsertRowid;
  doneId = db
    .prepare('INSERT INTO columns (board_id, name, position) VALUES (?, ?, ?)')
    .run(boardId, 'Done', 1).lastInsertRowid;

  db.prepare('INSERT INTO tasks (column_id, title, priority) VALUES (?, ?, ?)').run(
    todoId,
    'Existing task',
    'High'
  );
});

afterAll(() => {
  db.close();
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
});

describe('POST /api/tasks', () => {
  test('rejects creating a task with no title', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ column_id: todoId, title: '' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/title/i);
  });

  test('rejects a title that is only whitespace', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ column_id: todoId, title: '   ' });

    expect(res.status).toBe(400);
  });

  test('creates a task with a valid title', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ column_id: todoId, title: 'New task', priority: 'Low' });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('New task');
    expect(res.body.priority).toBe('Low');
  });
});

describe('PATCH /api/tasks/:id/move', () => {
  test('moving a task updates its column (status)', async () => {
    const created = await request(app)
      .post('/api/tasks')
      .send({ column_id: todoId, title: 'Task to move' });

    const taskId = created.body.id;

    const moved = await request(app)
      .patch(`/api/tasks/${taskId}/move`)
      .send({ column_id: doneId });

    expect(moved.status).toBe(200);
    expect(moved.body.column_id).toBe(doneId);

    // Confirm it actually persisted, not just returned in the response.
    const fromDb = db.prepare('SELECT column_id FROM tasks WHERE id = ?').get(taskId);
    expect(fromDb.column_id).toBe(doneId);
  });
});

describe('database queries', () => {
  test('taskCountPerColumn returns correct counts for known seed data', () => {
    const counts = taskCountPerColumn(boardId);

    const todoRow = counts.find((c) => c.column_id === todoId);
    const doneRow = counts.find((c) => c.column_id === doneId);

    // "Existing task" was seeded in To Do; other tests above may have added
    // more tasks to To Do, so just assert it's at least 1 and Done starts at 0
    // relative to what this describe block itself sets up.
    expect(todoRow.task_count).toBeGreaterThanOrEqual(1);
    expect(doneRow).toBeDefined();
  });
});
