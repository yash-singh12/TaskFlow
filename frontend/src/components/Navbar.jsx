import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <h1>TaskFlow</h1>
          <p>Project &amp; Task Management System</p>
        </Link>

        <nav className="navbar-links">
          {user ? (
            <>
              <NavLink to="/" end>
                Dashboard
              </NavLink>
              {user.role === 'Admin' && <NavLink to="/users">Users</NavLink>}
              <span className="navbar-user">
                {user.name} ({user.role})
              </span>
              <button onClick={handleLogout} className="btn btn-orange btn-sm">
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/register" className="btn btn-orange btn-sm">
                Register
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

