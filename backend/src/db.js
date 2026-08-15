const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

// Allow tests to point at a separate, throwaway database file
// so running tests never touches your real dev data.
const DB_FILE = process.env.TASKFLOW_DB || path.join(__dirname, '..', 'taskflow.db');

const db = new Database(DB_FILE);
db.pragma('foreign_keys = ON');

// Apply schema every time we boot. All statements use IF NOT EXISTS,
// so this is safe to run against an already-set-up database.
const schemaPath = path.join(__dirname, '..', 'schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf8');
db.exec(schema);

module.exports = db;
