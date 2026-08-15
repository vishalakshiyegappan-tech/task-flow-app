// Populates a fresh database with one sample board so the app
// isn't empty on first run. Safe to re-run: it clears existing
// data first (this is a dev seed script, not a migration).
const db = require('./src/db');

function seed() {
  const wipe = db.transaction(() => {
    db.prepare('DELETE FROM tasks').run();
    db.prepare('DELETE FROM columns').run();
    db.prepare('DELETE FROM boards').run();
  });
  wipe();

  const insertBoard = db.prepare('INSERT INTO boards (name) VALUES (?)');
  const boardId = insertBoard.run('Product Launch').lastInsertRowid;

  const insertColumn = db.prepare(
    'INSERT INTO columns (board_id, name, position) VALUES (?, ?, ?)'
  );
  const todoId = insertColumn.run(boardId, 'To Do', 0).lastInsertRowid;
  const inProgressId = insertColumn.run(boardId, 'In Progress', 1).lastInsertRowid;
  const doneId = insertColumn.run(boardId, 'Done', 2).lastInsertRowid;

  const insertTask = db.prepare(
    'INSERT INTO tasks (column_id, title, description, priority) VALUES (?, ?, ?, ?)'
  );

  insertTask.run(todoId, 'Design landing page', 'Wireframes for the new marketing site', 'High');
  insertTask.run(todoId, 'Write launch email', '', 'Medium');
  insertTask.run(todoId, 'Set up analytics', 'Configure event tracking before launch', 'Low');
  insertTask.run(inProgressId, 'Build signup form', 'With client + server validation', 'High');
  insertTask.run(inProgressId, 'API rate limiting', '', 'Medium');
  insertTask.run(doneId, 'Domain + hosting setup', '', 'Medium');
  insertTask.run(doneId, 'Logo finalized', 'Approved by design lead', 'Low');

  console.log(`Seeded board "Product Launch" (id ${boardId}) with 3 columns and 7 tasks.`);
}

seed();
