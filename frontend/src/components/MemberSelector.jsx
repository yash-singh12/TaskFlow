import { useState } from 'react';

export default function MemberSelector({
  members = [],
  allUsers = [],
  isAdmin,
  onAddMembers,
  onRemoveMember,
}) {
  const [expanded, setExpanded] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [saving, setSaving] = useState(false);

  const memberIds = new Set(members.map((m) => m.id));
  const availableUsers = allUsers.filter((u) => !memberIds.has(u.id));

  function toggleUser(userId) {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (selectedIds.length === 0) return;

    setSaving(true);
    try {
      await onAddMembers(selectedIds);
      setSelectedIds([]);
      setExpanded(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card">
      <div className="page-header" style={{ marginBottom: '10px' }}>
        <h3>Project Members ({members.length})</h3>
        {isAdmin && (
          <button
            type="button"
            className="expand-toggle"
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? '− Hide Add Members' : '+ Add Members'}
          </button>
        )}
      </div>

      {members.length === 0 ? (
        <p className="muted">No members added to this project yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {members.map((member) => (
            <li
              key={member.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 0',
                borderBottom: '1px solid #eef1f5',
              }}
            >
              <span>
                {member.name} <span className="muted">({member.role})</span>
              </span>
              {isAdmin && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onRemoveMember(member.id)}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {isAdmin && expanded && (
        <form onSubmit={handleAdd} style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #dce1e7' }}>
          <p style={{ fontWeight: 600, fontSize: '14px', marginBottom: '8px' }}>
            Select users to add:
          </p>
          {availableUsers.length === 0 ? (
            <p className="muted">All users are already members of this project.</p>
          ) : (
            <>
              <div style={{ maxHeight: '140px', overflowY: 'auto', marginBottom: '10px' }}>
                {availableUsers.map((u) => (
                  <label
                    key={u.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '6px',
                      fontSize: '14px',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(u.id)}
                      onChange={() => toggleUser(u.id)}
                    />
                    <span>
                      {u.name} ({u.email})
                    </span>
                  </label>
                ))}
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={saving || selectedIds.length === 0}
              >
                {saving ? 'Adding...' : 'Add Selected'}
              </button>
            </>
          )}
        </form>
      )}
    </div>
  );
}

