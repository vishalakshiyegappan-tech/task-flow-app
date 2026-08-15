const PRIORITY_CLASS = { Low: 'priority-low', Medium: 'priority-medium', High: 'priority-high' };

export default function TaskCard({ task, columns, onEdit, onDelete, onMove }) {
  return (
    <div className="task-card">
      <div className="task-card-top">
        <span className={`priority-badge ${PRIORITY_CLASS[task.priority]}`}>{task.priority}</span>
      </div>

      <h3 className="task-title">{task.title}</h3>
      {task.description && <p className="task-description">{task.description}</p>}

      <div className="task-card-actions">
        <select
          value={task.column_id}
          onChange={(e) => onMove(Number(e.target.value))}
          aria-label={`Move "${task.title}" to a different column`}
        >
          {columns.map((col) => (
            <option key={col.id} value={col.id}>
              {col.name}
            </option>
          ))}
        </select>
        <button className="link-btn" onClick={onEdit}>
          Edit
        </button>
        <button className="link-btn danger" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
}
