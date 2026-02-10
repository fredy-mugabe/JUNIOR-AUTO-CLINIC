import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { ReceptionistDashboard } from './pages/ReceptionistDashboard';
import { ManagerDashboard } from './pages/ManagerDashboard';
import { StorekeeperDashboard } from './pages/StorekeeperDashboard';
import { AccountantDashboard } from './pages/AccountantDashboard';
import { ROLES } from './config/roles';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/receptionist"
            element={
              <ProtectedRoute allowedRoles={[ROLES.RECEPTIONIST, ROLES.MANAGER]}>
                <ReceptionistDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/manager"
            element={
              <ProtectedRoute allowedRoles={[ROLES.MANAGER]}>
                <ManagerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/storekeeper"
            element={
              <ProtectedRoute allowedRoles={[ROLES.STOREKEEPER]}>
                <StorekeeperDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accountant"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ACCOUNTANT]}>
                <AccountantDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
