export default function TaskFilterBar({
  filters,
  onChange,
  members = [],
}) {
  function handleField(field, value) {
    onChange({ ...filters, [field]: value });
  }

  return (
    <div className="card" style={{ padding: '14px' }}>
      <div className="filter-bar" style={{ marginBottom: 0 }}>
        <input
          type="text"
          placeholder="Search task title..."
          value={filters.search}
          onChange={(e) => handleField('search', e.target.value)}
        />

        <select
          value={filters.status}
          onChange={(e) => handleField('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="To Do">To Do</option>
          <option value="In Progress">In Progress</option>
          <option value="Review">Review</option>
          <option value="Completed">Completed</option>
        </select>

        <select
          value={filters.priority}
          onChange={(e) => handleField('priority', e.target.value)}
        >
          <option value="">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>

        <select
          value={filters.assigned_to}
          onChange={(e) => handleField('assigned_to', e.target.value)}
        >
          <option value="">All Assignees</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <select
          value={filters.sort}
          onChange={(e) => handleField('sort', e.target.value)}
        >
          <option value="due_date_asc">Due Date (Earliest)</option>
          <option value="due_date_desc">Due Date (Latest)</option>
        </select>

        <select
          value={filters.overdue}
          onChange={(e) => handleField('overdue', e.target.value)}
        >
          <option value="">All Tasks</option>
          <option value="true">Overdue Only</option>
        </select>
      </div>
    </div>
  );
}

