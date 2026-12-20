export default function EmptyState({ title = 'No records found', message }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '28px 16px' }}>
      <h3 style={{ marginBottom: '6px', color: '#334155' }}>{title}</h3>
      {message && <p className="muted">{message}</p>}
    </div>
  );
}

