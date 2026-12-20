import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import CommentSection from '../components/CommentSection';

const ALLOWED_TRANSITIONS = {
  'To Do': ['In Progress'],
  'In Progress': ['To Do', 'Review', 'Completed'],
  Review: ['In Progress', 'Completed'],
  Completed: ['Review'],
};

export default function TaskDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadTask() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/tasks/${id}`);
      setTask(res.data.task);
      setComments(res.data.comments);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load task.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTask();
  }, [id]);

  async function handleStatusChange(newStatus) {
    setError('');
    setSuccess('');
    try {
      const res = await api.patch(`/tasks/${id}/status`, { status: newStatus });
      setTask((prev) => ({ ...prev, ...res.data.task }));
      setSuccess(`Status updated to "${newStatus}".`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update status.');
    }
  }

  async function handleAddComment(commentText) {
    const res = await api.post(`/tasks/${id}/comments`, { comment: commentText });
    setComments((prev) => [...prev, res.data.comment]);
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading task...</div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="container">
        <div className="alert alert-error">{error || 'Task not found.'}</div>
        <Link to="/" className="btn btn-secondary btn-sm">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const isAdmin = user?.role === 'Admin';
  const canUpdateStatus = isAdmin || task.assigned_to === user?.id;
  const nextStatuses = ALLOWED_TRANSITIONS[task.status] || [];

  return (
    <div className="container">
      <div style={{ marginBottom: '12px' }}>
        <Link to={`/projects/${task.project_id}`} className="btn btn-secondary btn-sm">
          ← Back to {task.project_name}
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="page-header" style={{ marginBottom: '10px' }}>
          <h2>{task.title}</h2>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <StatusBadge type="priority" value={task.priority} />
            <StatusBadge type="status" value={task.status} />
            {task.is_overdue && <StatusBadge type="overdue" value="Overdue" />}
          </div>
        </div>

        <p style={{ marginBottom: '14px' }}>
          {task.description || 'No description provided.'}
        </p>

        <div className="muted" style={{ marginBottom: '16px' }}>
          <div>Project: {task.project_name}</div>
          <div>Assignee: {task.assignee_name || 'Unassigned'}</div>
          <div>Due Date: {task.due_date}</div>
        </div>

        {canUpdateStatus && nextStatuses.length > 0 && (
          <div style={{ borderTop: '1px solid #e5e9ef', paddingTop: '12px' }}>
            <strong style={{ fontSize: '14px', display: 'block', marginBottom: '8px' }}>
              Update Status:
            </strong>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {nextStatuses.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleStatusChange(s)}
                >
                  Move to {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <CommentSection comments={comments} onAddComment={handleAddComment} />
    </div>
  );
}

