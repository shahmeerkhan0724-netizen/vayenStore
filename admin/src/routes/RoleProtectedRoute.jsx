import { Navigate, Outlet } from 'react-router-dom';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';

function RoleProtectedRoute({ allowedRoles = [] }) {
  const { admin, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen message="Checking permissions..." />;
  }

  if (!admin) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(admin.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default RoleProtectedRoute;
