import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';

const ALLOWED_TRANSITIONS = {
  'To Do': ['In Progress'],
  'In Progress': ['To Do', 'Review', 'Completed'],
  Review: ['In Progress', 'Completed'],
  Completed: ['Review'],
};

export default function TaskCard({
  task,
  currentUser,
  onStatusChange,
  onEdit,
}) {
  const isAdmin = currentUser?.role === 'Admin';
  const canUpdateStatus = isAdmin || task.assigned_to === currentUser?.id;
  const nextStatuses = ALLOWED_TRANSITIONS[task.status] || [];

  return (
    <div className="card" style={{ marginBottom: 0 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '8px',
          marginBottom: '8px',
        }}
      >
        <h4 style={{ fontSize: '16px' }}>
          <Link to={`/tasks/${task.id}`}>{task.title}</Link>
        </h4>
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <StatusBadge type="priority" value={task.priority} />
          <StatusBadge type="status" value={task.status} />
          {task.is_overdue && <StatusBadge type="overdue" value="Overdue" />}
        </div>
      </div>

      {task.description && (
        <p className="muted" style={{ marginBottom: '10px' }}>
          {task.description.length > 90
            ? `${task.description.slice(0, 90)}...`
            : task.description}
        </p>
      )}

      <div className="muted" style={{ marginBottom: '12px' }}>
        <div>Assignee: {task.assignee_name || 'Unassigned'}</div>
        <div>Due Date: {task.due_date}</div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        {canUpdateStatus ? (
          <select
            value={task.status}
            onChange={(e) => onStatusChange(task.id, e.target.value)}
            style={{ padding: '5px 8px', borderRadius: '4px', border: '1px solid #c5cdd6', fontSize: '13px' }}
          >
            <option value={task.status}>{task.status}</option>
            {nextStatuses.map((s) => (
              <option key={s} value={s}>
                Move to: {s}
              </option>
            ))}
          </select>
        ) : (
          <span className="muted">View only</span>
        )}

        <div style={{ display: 'flex', gap: '6px' }}>
          <Link to={`/tasks/${task.id}`} className="btn btn-primary btn-sm">
            Details
          </Link>
          {isAdmin && onEdit && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onEdit(task)}
            >
              Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

