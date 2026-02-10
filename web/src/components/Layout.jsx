import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ROLE_LABELS } from '../config/roles';
import './Layout.css';

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const roleLabel = ROLE_LABELS[user?.role] || user?.role || 'Unknown';

  return (
    <div className="app-layout">
      <header className="app-header">
        <h1>Junior Auto Clinic</h1>
        <div className="user-info">
          <span>{user?.username} ({roleLabel})</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>
      <main className="app-main">
        {children}
      </main>
    </div>
  );
};
