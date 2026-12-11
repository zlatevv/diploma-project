import { Navigate, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { EmptyState } from './ui.jsx';

export default function RequireRole({ roles, children }) {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (roles && !roles.includes(role)) {
    return <div className="card"><EmptyState icon={Lock} title="Restricted page" text="Your account doesn't have access to this page." /></div>;
  }
  return children;
}
