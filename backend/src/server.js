const express = require('express');
const cors = require('cors');

const boardsRouter = require('./routes/boards');
const tasksRouter = require('./routes/tasks');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/boards', boardsRouter);
app.use('/api/tasks', tasksRouter);

// Fallback for unknown routes so the frontend gets JSON, not an HTML 404 page.
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Catch-all error handler so a thrown error never sends a raw stack trace
// (or a blank response) to the client.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 4000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`TaskFlow backend running on http://localhost:${PORT}`);
  });
}

module.exports = app;
