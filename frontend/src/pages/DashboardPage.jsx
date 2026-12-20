import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import StatusChart from '../components/StatusChart';
import ProjectCard from '../components/ProjectCard';
import ProjectFormModal from '../components/ProjectFormModal';
import EmptyState from '../components/EmptyState';

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'Admin';

  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const [statsRes, projectsRes] = await Promise.all([
        api.get('/tasks/stats'),
        api.get('/projects'),
      ]);
      setStats(statsRes.data);
      setProjects(projectsRes.data.projects);

      if (isAdmin) {
        const usersRes = await api.get('/auth/users');
        setUsers(usersRes.data.users);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [isAdmin]);

  async function handleSaveProject(formData) {
    setSuccess('');
    if (editingProject) {
      await api.put(`/projects/${editingProject.id}`, formData);
      setSuccess('Project updated successfully.');
    } else {
      await api.post('/projects', formData);
      setSuccess('Project created successfully.');
    }
    setEditingProject(null);
    await loadDashboard();
  }

  async function handleDeleteProject(projectId) {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/projects/${projectId}`);
      setSuccess('Project deleted.');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete project.');
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <h2>Welcome, {user.name}</h2>
        <div className="notice-box">
          <strong>Role ({user.role}):</strong>{' '}
          {isAdmin
            ? 'You can create and manage projects, assign members, create tasks, and view all progress.'
            : 'You can view projects you belong to, update statuses of your assigned tasks, and post comments.'}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {stats && (
        <>
          <div className="stats-grid">
            <StatCard label="Total Projects" value={stats.totalProjects} />
            <StatCard label="Total Tasks" value={stats.totalTasks} />
            <StatCard label="Pending Tasks" value={stats.pendingTasks} color="#d97706" />
            <StatCard label="Completed Tasks" value={stats.completedTasks} color="#16a34a" />
            <StatCard label="Overdue Tasks" value={stats.overdueTasks} color="#c62828" />
          </div>

          <StatusChart byStatus={stats.byStatus} totalTasks={stats.totalTasks} />
        </>
      )}

      <div className="page-header">
        <h2>Projects</h2>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
          >
            + New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <EmptyState
          title="No projects available"
          message={
            isAdmin
              ? 'Click "+ New Project" to create your first project.'
              : 'You have not been added to any projects yet.'
          }
        />
      ) : (
        <div className="cards-grid">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              isAdmin={isAdmin}
              onEdit={(p) => {
                setEditingProject(p);
                setModalOpen(true);
              }}
              onDelete={handleDeleteProject}
            />
          ))}
        </div>
      )}

      <ProjectFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
        onSubmit={handleSaveProject}
        initialData={editingProject}
        users={users}
      />
    </div>
  );
}

