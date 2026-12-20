import { useState } from 'react';

export default function CommentSection({ comments = [], onAddComment }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!text.trim()) {
      setError('Please enter a comment.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddComment(text.trim());
      setText('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add comment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card">
      <h3 style={{ marginBottom: '12px' }}>Comments ({comments.length})</h3>

      {comments.length === 0 ? (
        <p className="muted" style={{ marginBottom: '14px' }}>
          No comments yet. Start the discussion below.
        </p>
      ) : (
        <div style={{ marginBottom: '16px' }}>
          {comments.map((c) => (
            <div
              key={c.id}
              style={{
                padding: '10px 12px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '4px',
                marginBottom: '8px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <strong style={{ fontSize: '14px' }}>
                  {c.user_name} <span className="muted">({c.user_role})</span>
                </strong>
                <span className="muted">{c.created_at}</span>
              </div>
              <p style={{ fontSize: '14px' }}>{c.comment}</p>
            </div>
          ))}
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Add a Comment</label>
          <textarea
            rows="2"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write an update or question..."
          />
        </div>
        <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
          {submitting ? 'Posting...' : 'Post Comment'}
        </button>
      </form>
    </div>
  );
}

