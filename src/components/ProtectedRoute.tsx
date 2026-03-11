import { Navigate } from 'react-router-dom';
import { useAuth, UserRole } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  requireApproval?: boolean;
}

export const ProtectedRoute = ({
  children,
  allowedRoles,
  requireApproval = false
}: ProtectedRouteProps) => {
  const { user, loading } = useAuth();

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Check for admin authentication
  const adminToken = localStorage.getItem('adminToken');
  const adminData = localStorage.getItem('admin');

  // If admin role is required and we have admin auth
  if (allowedRoles?.includes('admin') && adminToken && adminData) {
    return <>{children}</>;
  }

  // If admin role is required but no admin auth
  if (allowedRoles?.includes('admin') && (!adminToken || !adminData)) {
    return <Navigate to="/admin/login" replace />;
  }

  // Regular user authentication
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  if (requireApproval && user.role === 'recruiter' && !user.isApproved) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center max-w-md px-4">
          <div className="text-warning text-6xl mb-4">⏳</div>
          <h1 className="text-2xl font-bold mb-2">Approval Pending</h1>
          <p className="text-muted-foreground">
            Your recruiter account is awaiting admin approval.
            You'll receive access once your account is verified.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
