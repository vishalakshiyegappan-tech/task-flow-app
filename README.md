# TaskFlow

A small task board (Board → Columns → Tasks), built as a take-home assignment.

- **Frontend:** React (JavaScript) + Vite
- **Backend:** Node.js + Express
- **Database:** SQLite (via `better-sqlite3`)

## Project structure

```
taskflow/
├── backend/
│   ├── src/
│   │   ├── server.js       # Express app + route wiring
│   │   ├── db.js           # Opens the SQLite file, applies schema.sql on boot
│   │   ├── queries.js      # The two non-trivial SQL queries, kept in one place
│   │   └── routes/
│   │       ├── boards.js   # GET board (with columns+tasks), GET stats
│   │       └── tasks.js    # create / edit / move / delete / filter-by-priority
│   ├── schema.sql          # Table definitions (types, PKs, FKs, NOT NULL)
│   ├── seed.js              # Populates a sample board on first run
│   └── tests/
│       └── tasks.test.js   # Backend tests (see "Tests" below)
└── frontend/
    └── src/
        ├── App.jsx          # Top-level state: loads board, holds filters/modal state
        ├── api.js           # fetch wrapper, surfaces backend errors as messages
        └── components/
            ├── FilterBar.jsx
            ├── Column.jsx
            ├── TaskCard.jsx
            └── TaskModal.jsx  # create/edit form
```

## Setup (from a fresh clone)

You'll need [Node.js](https://nodejs.org) (v18+) installed.

**1. Backend**

```
cd backend
npm install
npm run seed
npm run dev
```

This starts the API on `http://localhost:4000` and creates `backend/taskflow.db`
(a fresh SQLite file, populated by the seed script with one sample board).

**2. Frontend** (in a separate terminal)

```
cd frontend
npm install
npm run dev
```

This starts the app on `http://localhost:5173`. The dev server proxies
`/api/*` requests to the backend, so just open that URL in your browser.

**3. Run the tests** (optional, from the `backend` folder)

```
npm test
```

## Database schema

See [`backend/schema.sql`](backend/schema.sql) for the full file. Summary:

```sql
CREATE TABLE boards (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE columns (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  board_id INTEGER NOT NULL,
  name     TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
);

CREATE TABLE tasks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  column_id   INTEGER NOT NULL,
  title       TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description TEXT,
  priority    TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low','Medium','High')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (column_id) REFERENCES columns(id) ON DELETE CASCADE
);
```

A task's "status" is represented by which column it belongs to (`column_id`),
rather than a separate status field — moving a task between columns is just
an update to that foreign key.

## The two required non-trivial queries

Both live in `backend/src/queries.js`:

1. **Count of tasks per column, for a board** — `taskCountPerColumn(boardId)`.
   A `LEFT JOIN` + `GROUP BY` so columns with zero tasks still appear with a
   count of 0 (an `INNER JOIN` would hide them). Exposed at
   `GET /api/boards/:id/stats`.

2. **Tasks with a given priority, newest first, for a board** —
   `tasksByPriority(boardId, priority)`. Joins `tasks` to `columns` to scope
   by board (tasks don't store `board_id` directly — it's derived through
   the column). Exposed at `GET /api/tasks/by-priority?board_id=&priority=`.

## Tests

`backend/tests/tasks.test.js`, run with `npm test` in `backend/`. Uses a
separate throwaway SQLite file (`backend/tests/test.db`) so tests never
touch your dev database.

1. Creating a task with an empty (or whitespace-only) title is rejected
   with a 400 and a clear error — enforced on the backend, not just the form.
2. Moving a task (`PATCH /api/tasks/:id/move`) updates its `column_id`, and
   the change is verified by reading straight back from the database.
3. `taskCountPerColumn` (the database-layer query) returns correct counts
   for known seed data.

## Decisions & assumptions

- **Move control:** used a dropdown (per-card) instead of drag-and-drop,
  per the assignment's own guidance that a working dropdown beats a broken
  drag-and-drop within a tight time budget.
- **Single board:** the UI hardcodes board id `1` (the seeded board) rather
  than building board-switching UI, since multi-board/multi-team management
  was explicitly out of scope.
- **Status = column:** rather than a separate `status` column duplicating
  `column_id`, a task's status *is* which column it's in. Simpler schema,
  one less place for the two to drift out of sync.
- **Priority filter scope:** filtering by priority narrows the tasks shown
  inside each column, rather than hiding whole columns — felt more useful
  for a board where you still want to see column structure while filtering.
- **Search (stretch goal):** implemented client-side title search as the
  one stretch goal, since it was explicitly listed as "nice to have" and
  is low-risk to the working core.
- **Error handling:** the frontend distinguishes network failures (backend
  unreachable) from validation failures (backend rejected the request) and
  shows the actual message from the backend where available, rather than a
  generic "something went wrong."

## What I'd improve with more time

- Drag-and-drop, as the alternative stretch goal.
- Optimistic UI for task create/edit (currently only move/delete are
  optimistic; create/edit wait for the server round-trip).
- Board-switching UI, now that the schema already supports multiple boards.
- Deploying to a live host (Render/Railway) so the link is directly openable.

## Time spent

Roughly 5–6 hours across the 3 days — most of it on getting the backend queries and validation right, and testing the full flow end to end.

## Something I looked up / found interesting
I learned that better-sqlite3 runs queries synchronously rather than with promises, since SQLite is just reading a local file — no network round-trip to wait on. It made the query code in queries.js much simpler than I expected.
