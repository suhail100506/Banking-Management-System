import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 border-4 border-gray-250 dark:border-gray-700 rounded-full" />
          <div className="absolute inset-0 border-4 border-secondary rounded-full animate-spin border-t-transparent" />
        </div>
      </div>
    );
  }

  if (!user) {
    // Redirect to login but keep location history
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

export default ProtectedRoute;
