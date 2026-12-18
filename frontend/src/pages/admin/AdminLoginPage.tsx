import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Shield, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { apiRequest, ApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import type { AuthUser } from '../../types';

export function AdminLoginPage() {
  const { user, loading, adminBootstrapRequired, setAuthUser, refreshAuth } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [claimForm, setClaimForm] = useState({
    firstName: 'System',
    lastName: 'Administrator',
    username: 'fortora_admin',
    email: '',
    password: '',
    confirmPassword: '',
  });

  if (!loading && user?.roles.includes('admin') && user.registrationStatus === 'Approved' && user.accountStatus === 'Active') {
    return <Navigate to="/admin/overview" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          portal: 'admin',
        }),
      });
      setAuthUser(res.user);
      navigate('/admin/overview', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Administrator sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/admin/bootstrap', {
        method: 'POST',
        body: JSON.stringify({
          ...claimForm,
          username: claimForm.username.trim().toLowerCase(),
          email: claimForm.email.trim().toLowerCase(),
        }),
      });
      setAuthUser(res.user);
      await refreshAuth();
      navigate('/admin/overview', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to initialize administrator.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="w-full max-w-md rounded-xl border border-slate-800/90 bg-[#0C1322] p-6 sm:p-8 shadow-2xl">
        {adminBootstrapRequired ? (
          <>
            <div className="mb-6">
              <div className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>First-Run Administrator Setup</span>
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
                Initialize Primary Admin
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                No administrator exists yet and no bootstrap password is set in environment variables.
                Create the initial administrator account now—this setup locks permanently once claimed.
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleBootstrap} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">First Name</label>
                  <input
                    type="text"
                    required
                    value={claimForm.firstName}
                    onChange={(e) => setClaimForm({ ...claimForm, firstName: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Last Name</label>
                  <input
                    type="text"
                    required
                    value={claimForm.lastName}
                    onChange={(e) => setClaimForm({ ...claimForm, lastName: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Admin Username</label>
                <input
                  type="text"
                  required
                  value={claimForm.username}
                  onChange={(e) => setClaimForm({ ...claimForm, username: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Admin Email</label>
                <input
                  type="email"
                  required
                  value={claimForm.email}
                  onChange={(e) => setClaimForm({ ...claimForm, email: e.target.value })}
                  placeholder="admin@fortora-avex.com"
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Password</label>
                  <input
                    type="password"
                    required
                    value={claimForm.password}
                    onChange={(e) => setClaimForm({ ...claimForm, password: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Confirm</label>
                  <input
                    type="password"
                    required
                    value={claimForm.confirmPassword}
                    onChange={(e) => setClaimForm({ ...claimForm, confirmPassword: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500">Minimum 8 characters with uppercase, lowercase, and number.</p>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {submitting ? 'Creating Administrator...' : 'Create Primary Administrator'}
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="mb-6">
              <div className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-blue-400">
                <Shield className="h-4 w-4" />
                <span>Restricted Governance Portal</span>
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
                Administrator Sign In
              </h1>
              <p className="mt-1.5 text-sm text-slate-400">
                Sign in with an active administrator account to manage registrations and users.
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="admin-id" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Administrator Email or Username
                </label>
                <input
                  id="admin-id"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-pw" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Password
                </label>
                <input
                  id="admin-pw"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {submitting ? 'Verifying Credentials...' : 'Sign In to Admin Console'}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-800 pt-4 text-center text-xs text-slate-400">
              <Link to="/login" className="hover:text-slate-200">
                Return to Client Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
