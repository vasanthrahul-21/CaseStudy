import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, loading, pendingUser } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-900">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-medical-400 animate-spin" />
          <span className="text-white/60 text-sm">Verifying security session...</span>
        </div>
      </div>
    );
  }

  if (pendingUser) {
    return <Navigate to="/pending-approval" replace />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Super Admin can access all dashboards
  if (user.role === 'ADMIN') {
    return children;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // Redirect to their respective authorized dashboard
    if (user.role === 'DRIVER') return <Navigate to="/driver" replace />;
    if (user.role === 'HOSPITAL_STAFF') return <Navigate to="/hospital" replace />;
    if (user.role === 'DISPATCHER') return <Navigate to="/dispatcher" replace />;
    if (user.role === 'PATIENT') return <Navigate to="/emergency" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
}
