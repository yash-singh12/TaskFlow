import { Link } from 'react-router-dom';

export default function ProjectCard({ project, isAdmin, onEdit, onDelete }) {
  return (
    <div className="card" style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: '6px' }}>
        <Link to={`/projects/${project.id}`}>{project.name}</Link>
      </h3>
      <p className="muted" style={{ marginBottom: '10px', minHeight: '38px' }}>
        {project.description || 'No description provided.'}
      </p>

      <div className="muted" style={{ marginBottom: '10px' }}>
        <div>Start: {project.start_date}</div>
        <div>Deadline: {project.deadline}</div>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
          <span>Progress</span>
          <span>
            {project.completed_tasks}/{project.total_tasks} tasks ({project.progress}%)
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${project.progress}%` }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
        <Link to={`/projects/${project.id}`} className="btn btn-primary btn-sm">
          Open Project
        </Link>
        {isAdmin && (
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onEdit(project)}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete(project.id)}
            >
              Delete
            </button>
          </>
        )}
      </div>
    </div>
  );
}

