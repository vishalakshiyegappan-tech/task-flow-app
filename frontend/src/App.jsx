import { useEffect, useState, useCallback } from 'react';
import * as api from './api';
import FilterBar from './components/FilterBar.jsx';
import Column from './components/Column.jsx';
import TaskModal from './components/TaskModal.jsx';

// Hardcoded to the single seeded board - multi-board switching is out of
// scope per the assignment brief (no user accounts / multiple teams).
const BOARD_ID = 1;

export default function App() {
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [searchText, setSearchText] = useState('');

  // modal state: null = closed, 'create' = new task, or a task object to edit
  const [modalState, setModalState] = useState(null);
  const [createInColumn, setCreateInColumn] = useState(null);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getBoard(
        BOARD_ID,
        priorityFilter !== 'All' ? priorityFilter : undefined
      );
      setBoard(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [priorityFilter]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  async function handleCreate(taskData) {
    // Optimistic-ish: we just refetch after success, but we keep the
    // modal open + show the error inline if it fails, rather than
    // silently closing on a bad request.
    await api.createTask({ ...taskData, column_id: createInColumn });
    setModalState(null);
    setCreateInColumn(null);
    await loadBoard();
  }

  async function handleEditSave(taskId, updates) {
    await api.updateTask(taskId, updates);
    setModalState(null);
    await loadBoard();
  }

  async function handleDelete(taskId) {
    const previousBoard = board;
    // Optimistic update: remove it from the UI immediately.
    setBoard((prev) => ({
      ...prev,
      columns: prev.columns.map((col) => ({
        ...col,
        tasks: col.tasks.filter((t) => t.id !== taskId),
      })),
    }));
    try {
      await api.deleteTask(taskId);
    } catch (err) {
      // Roll back on failure and surface the error.
      setBoard(previousBoard);
      setError(err.message);
    }
  }

  async function handleMove(taskId, newColumnId) {
    const previousBoard = board;
    // Optimistic update: move the card in local state right away so the
    // UI feels instant, then reconcile with the server response.
    setBoard((prev) => {
      let movedTask = null;
      const stripped = prev.columns.map((col) => {
        const stillHere = [];
        col.tasks.forEach((t) => {
          if (t.id === taskId) movedTask = t;
          else stillHere.push(t);
        });
        return { ...col, tasks: stillHere };
      });
      if (!movedTask) return prev;
      return {
        ...prev,
        columns: stripped.map((col) =>
          col.id === newColumnId
            ? { ...col, tasks: [{ ...movedTask, column_id: newColumnId }, ...col.tasks] }
            : col
        ),
      };
    });

    try {
      await api.moveTask(taskId, newColumnId);
    } catch (err) {
      setBoard(previousBoard);
      setError(err.message);
    }
  }

  if (loading && !board) {
    return <div className="status-message">Loading board…</div>;
  }

  if (error && !board) {
    return (
      <div className="status-message error">
        <p>{error}</p>
        <button onClick={loadBoard}>Retry</button>
      </div>
    );
  }

  const filteredColumns = board.columns.map((col) => ({
    ...col,
    tasks: col.tasks.filter((t) =>
      searchText.trim() ? t.title.toLowerCase().includes(searchText.trim().toLowerCase()) : true
    ),
  }));

  return (
    <div className="app">
      <header className="app-header">
        <h1>{board.name}</h1>
        <FilterBar
          priority={priorityFilter}
          onPriorityChange={setPriorityFilter}
          searchText={searchText}
          onSearchChange={setSearchText}
        />
      </header>

      {error && (
        <div className="error-banner">
          {error}
          <button onClick={() => setError('')}>Dismiss</button>
        </div>
      )}

      <div className="board">
        {filteredColumns.map((col) => (
          <Column
            key={col.id}
            column={col}
            allColumns={board.columns}
            onAddTask={() => {
              setCreateInColumn(col.id);
              setModalState('create');
            }}
            onEditTask={(task) => setModalState(task)}
            onDeleteTask={handleDelete}
            onMoveTask={handleMove}
          />
        ))}
      </div>

      {modalState === 'create' && (
        <TaskModal
          title="New task"
          onCancel={() => {
            setModalState(null);
            setCreateInColumn(null);
          }}
          onSave={handleCreate}
        />
      )}

      {modalState && modalState !== 'create' && (
        <TaskModal
          title="Edit task"
          initialTask={modalState}
          onCancel={() => setModalState(null)}
          onSave={(updates) => handleEditSave(modalState.id, updates)}
        />
      )}
    </div>
  );
}
