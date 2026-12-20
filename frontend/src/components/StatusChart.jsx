export default function StatusChart({ byStatus = {}, totalTasks = 0 }) {
  const statuses = [
    { label: 'To Do', color: '#64748b' },
    { label: 'In Progress', color: '#1d4ed8' },
    { label: 'Review', color: '#d97706' },
    { label: 'Completed', color: '#16a34a' },
  ];

  return (
    <div className="card">
      <h3 style={{ marginBottom: '12px' }}>Tasks by Status</h3>
      {statuses.map(({ label, color }) => {
        const count = byStatus[label] || 0;
        const percent = totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;

        return (
          <div key={label} className="status-bar-row">
            <span className="status-bar-label">{label}</span>
            <div className="status-bar-track">
              <div
                className="status-bar-fill"
                style={{ width: `${percent}%`, backgroundColor: color }}
              />
            </div>
            <span style={{ width: '55px', textAlign: 'right', fontSize: '13px' }}>
              {count} ({percent}%)
            </span>
          </div>
        );
      })}
    </div>
  );
}

