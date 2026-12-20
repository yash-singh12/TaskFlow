import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import MemberSelector from '../components/MemberSelector';
import TaskFilterBar from '../components/TaskFilterBar';
import TaskCard from '../components/TaskCard';
import TaskFormModal from '../components/TaskFormModal';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = user?.role === 'Admin';

  const [project, setProject] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    assigned_to: '',
    sort: 'due_date_asc',
    overdue: '',
  });
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  async function loadProject() {
    const res = await api.get(`/projects/${id}`);
    setProject(res.data.project);
  }

  async function loadTasks(targetPage = page) {
    const res = await api.get('/tasks', {
      params: {
        project_id: id,
        search: filters.search,
        status: filters.status,
        priority: filters.priority,
        assigned_to: filters.assigned_to,
        sort: filters.sort,
        overdue: filters.overdue,
        page: targetPage,
        limit: 6,
      },
    });
    setTasks(res.data.tasks);
    setPagination(res.data.pagination);
  }

  async function loadInitial() {
    setLoading(true);
    setError('');
    try {
      await loadProject();
      await loadTasks(1);
      if (isAdmin) {
        const usersRes = await api.get('/auth/users');
        setAllUsers(usersRes.data.users);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load project.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInitial();
  }, [id, isAdmin]);

  useEffect(() => {
    if (!loading) {
      setPage(1);
      loadTasks(1).catch((err) => {
        setError(err.response?.data?.error || 'Failed to filter tasks.');
      });
    }
  }, [filters]);

  async function handlePageChange(newPage) {
    setPage(newPage);
    try {
      await loadTasks(newPage);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load tasks.');
    }
  }

  async function handleAddMembers(memberIds) {
    setError('');
    setSuccess('');
    try {
      await api.post(`/projects/${id}/members`, { memberIds });
      setSuccess('Members added.');
      await loadProject();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add members.');
    }
  }

  async function handleRemoveMember(userId) {
    if (!window.confirm('Remove this member from the project?')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/projects/${id}/members/${userId}`);
      setSuccess('Member removed.');
      await loadProject();
      await loadTasks(page);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to remove member.');
    }
  }

  async function handleSaveTask(formData) {
    setSuccess('');
    if (editingTask) {
      await api.put(`/tasks/${editingTask.id}`, formData);
      setSuccess('Task updated.');
    } else {
      await api.post('/tasks', { ...formData, project_id: Number(id) });
      setSuccess('Task created.');
    }
    setEditingTask(null);
    await loadProject();
    await loadTasks(page);
  }

  async function handleStatusChange(taskId, newStatus) {
    setError('');
    setSuccess('');
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      setSuccess(`Task moved to "${newStatus}".`);
      await loadProject();
      await loadTasks(page);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update task status.');
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading project...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="container">
        <div className="alert alert-error">{error || 'Project not found.'}</div>
        <Link to="/" className="btn btn-secondary btn-sm">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ marginBottom: '12px' }}>
        <Link to="/" className="btn btn-secondary btn-sm">
          ← Back to Dashboard
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <h2 style={{ marginBottom: '6px' }}>{project.name}</h2>
        <p className="muted" style={{ marginBottom: '10px' }}>
          {project.description || 'No description provided.'}
        </p>
        <p className="muted" style={{ marginBottom: '10px' }}>
          Start: {project.start_date} | Deadline: {project.deadline}
        </p>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
            <strong>Completion Progress</strong>
            <span>
              {project.completed_tasks}/{project.total_tasks} tasks ({project.progress}%)
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${project.progress}%` }} />
          </div>
        </div>
      </div>

      <MemberSelector
        members={project.members || []}
        allUsers={allUsers}
        isAdmin={isAdmin}
        onAddMembers={handleAddMembers}
        onRemoveMember={handleRemoveMember}
      />

      <div className="page-header">
        <h3>Tasks ({pagination.total})</h3>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
          >
            + New Task
          </button>
        )}
      </div>

      <TaskFilterBar
        filters={filters}
        onChange={setFilters}
        members={project.members || []}
      />

      {tasks.length === 0 ? (
        <EmptyState
          title="No matching tasks"
          message="Try adjusting your search or filters, or create a new task."
        />
      ) : (
        <>
          <div className="cards-grid">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                currentUser={user}
                onStatusChange={handleStatusChange}
                onEdit={(t) => {
                  setEditingTask(t);
                  setTaskModalOpen(true);
                }}
              />
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={handlePageChange}
          />
        </>
      )}

      <TaskFormModal
        isOpen={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
        initialData={editingTask}
        members={project.members || []}
      />
    </div>
  );
}

