import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { UserWorkspaceLayout } from '../layouts/UserWorkspaceLayout';
import { AdminWorkspaceLayout } from '../layouts/AdminWorkspaceLayout';

function LoadingShell() {
  return (
    <div className="min-h-screen bg-[#060A13] flex items-center justify-center px-4">
      <div className="flex flex-col items-center gap-3 text-slate-400">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
        <p className="text-sm">Verifying session...</p>
      </div>
    </div>
  );
}

export function RequireApprovedUser({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingShell />;
  if (!user) return <Navigate to="/login" replace />;

  if (user.registrationStatus === 'Pending') {
    return <Navigate to="/pending" replace />;
  }
  if (user.registrationStatus === 'Rejected') {
    return <Navigate to="/rejected" replace />;
  }
  if (user.accountStatus !== 'Active') {
    return <Navigate to="/login" replace />;
  }

  return <UserWorkspaceLayout>{children}</UserWorkspaceLayout>;
}

export function RequireAdminUser({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingShell />;
  if (!user) return <Navigate to="/admin/login" replace />;

  if (
    !user.roles.includes('admin') ||
    user.registrationStatus !== 'Approved' ||
    user.accountStatus !== 'Active'
  ) {
    return <Navigate to="/admin/login" replace />;
  }

  return <AdminWorkspaceLayout>{children}</AdminWorkspaceLayout>;
}

export function PublicAuthRedirect({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingShell />;

  if (user) {
    if (user.registrationStatus === 'Pending') return <Navigate to="/pending" replace />;
    if (user.registrationStatus === 'Rejected') return <Navigate to="/rejected" replace />;
    if (user.registrationStatus === 'Approved' && user.accountStatus === 'Active') {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
}
