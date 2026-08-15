const PRIORITIES = ['All', 'Low', 'Medium', 'High'];

export default function FilterBar({ priority, onPriorityChange, searchText, onSearchChange }) {
  return (
    <div className="filter-bar">
      <div className="priority-filter">
        {PRIORITIES.map((p) => (
          <button
            key={p}
            className={p === priority ? 'filter-btn active' : 'filter-btn'}
            onClick={() => onPriorityChange(p)}
          >
            {p}
          </button>
        ))}
      </div>
      <input
        type="text"
        className="search-box"
        placeholder="Search by title…"
        value={searchText}
        onChange={(e) => onSearchChange(e.target.value)}
      />
    </div>
  );
}
