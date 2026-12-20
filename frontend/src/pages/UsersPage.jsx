import { useEffect, useState } from 'react';
import api from '../api/axios';
import EmptyState from '../components/EmptyState';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/auth/users')
      .then((res) => setUsers(res.data.users))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load users.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <h2>Registered Users ({users.length})</h2>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {users.length === 0 ? (
        <EmptyState title="No users found" message="Registered users will appear here." />
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

