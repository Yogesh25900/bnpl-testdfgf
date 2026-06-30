import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { usersApi } from '@/api/users.api';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
  redirectTo?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  redirectTo,
}) => {
  const { isAuthenticated, accessToken, hasHydrated, user, setUser, logout } = useAuth();
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      if (!isAuthenticated || !accessToken) {
        setIsRefreshingProfile(false);
        return;
      }

      try {
        const profile = await usersApi.getMe();
        if (!cancelled) {
          setUser(profile);
        }
      } catch (error) {
        if (!cancelled) {
          logout();
        }
      } finally {
        if (!cancelled) {
          setIsRefreshingProfile(false);
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [accessToken, isAuthenticated, logout, setUser]);

  // Wait for store to hydrate from localStorage
  if (!hasHydrated) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!isAuthenticated || !accessToken) {
    return <Navigate to="/login" replace />;
  }

  if (isRefreshingProfile) {
    return <div className="flex items-center justify-center h-screen text-gray-600">Loading your account...</div>;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    if (redirectTo) {
      return <Navigate to={redirectTo} replace />;
    }

    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }

  return <>{children}</>;
};
