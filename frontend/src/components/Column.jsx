import TaskCard from './TaskCard.jsx';

export default function Column({ column, allColumns, onAddTask, onEditTask, onDeleteTask, onMoveTask }) {
  return (
    <div className="column">
      <div className="column-header">
        <h2>{column.name}</h2>
        <span className="task-count">{column.tasks.length}</span>
      </div>

      <div className="task-list">
        {column.tasks.length === 0 && <p className="empty-hint">No tasks here</p>}
        {column.tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            columns={allColumns}
            onEdit={() => onEditTask(task)}
            onDelete={() => onDeleteTask(task.id)}
            onMove={(newColumnId) => onMoveTask(task.id, newColumnId)}
          />
        ))}
      </div>

      <button className="add-task-btn" onClick={onAddTask}>
        + Add task
      </button>
    </div>
  );
}
