export default function StatusBadge({ type = 'status', value }) {
  const classMap = {
    'To Do': 'badge-todo',
    'In Progress': 'badge-inprogress',
    Review: 'badge-review',
    Completed: 'badge-completed',
    Low: 'badge-low',
    Medium: 'badge-medium',
    High: 'badge-high',
    Overdue: 'badge-overdue',
  };

  const badgeClass = classMap[value] || 'badge-todo';

  return (
    <span className={`badge ${badgeClass}`} title={type}>
      {value}
    </span>
  );
}

