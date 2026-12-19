import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <Link to="/" className="brand">PingWatch</Link>
      {user && (
        <div className="nav-right">
          <span className="muted">{user.name}</span>
          <button className="btn small" onClick={handleLogout}>Logout</button>
        </div>
      )}
    </header>
  );
}