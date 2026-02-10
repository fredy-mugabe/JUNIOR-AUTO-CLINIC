import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ROLES } from '../config/roles';

export const Dashboard = () => {
  const { user } = useAuth();

  // Route to role-specific dashboards
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  switch (user.role) {
    case ROLES.RECEPTIONIST:
      return <Navigate to="/receptionist" replace />;
    case ROLES.MANAGER:
      return <Navigate to="/manager" replace />;
    case ROLES.STOREKEEPER:
      return <Navigate to="/storekeeper" replace />;
    case ROLES.ACCOUNTANT:
      return <Navigate to="/accountant" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};
