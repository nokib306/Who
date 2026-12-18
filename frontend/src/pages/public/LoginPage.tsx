import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { apiRequest, ApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { signInWithGooglePopup, syncUserProfileToFirestore } from '../../lib/firebase';
import type { AuthUser } from '../../types';

export function LoginPage() {
  const navigate = useNavigate();
  const { setAuthUser } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          portal: 'user',
        }),
      });
      setAuthUser(res.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'ACCOUNT_PENDING') {
          navigate('/pending', { state: err.details, replace: true });
          return;
        }
        if (err.code === 'ACCOUNT_REJECTED') {
          navigate('/rejected', { state: err.details, replace: true });
          return;
        }
        setError(err.message);
      } else {
        setError('Sign in failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      const fb = await signInWithGooglePopup();
      const res = await apiRequest<{ user: AuthUser }>('/api/auth/firebase-google', {
        method: 'POST',
        body: JSON.stringify({ idToken: fb.idToken, portal: 'user' }),
      });
      syncUserProfileToFirestore({
        uid: fb.uid,
        userCode: res.user.userCode,
        email: res.user.email,
        displayName: `${res.user.firstName} ${res.user.lastName}`,
        registrationStatus: res.user.registrationStatus,
        accountStatus: res.user.accountStatus,
      }).catch(() => {});
      setAuthUser(res.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'ACCOUNT_PENDING') {
          navigate('/pending', { state: err.details, replace: true });
          return;
        }
        if (err.code === 'ACCOUNT_REJECTED') {
          navigate('/rejected', { state: err.details, replace: true });
          return;
        }
        setError(err.message);
      } else {
        setError('Google sign in failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="w-full max-w-md rounded-xl border border-slate-800/90 bg-[#0C1322] p-6 sm:p-8 shadow-2xl">
        <div className="mb-6">
          <div className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-blue-400">
            <Lock className="h-3.5 w-3.5" />
            <span>Client Workspace Access</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Sign in to Fortora Avex Trade
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Enter your approved email or username to access your trading workspace.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="identifier" className="mb-1.5 block text-xs font-medium text-slate-300">
              Email or Username
            </label>
            <input
              id="identifier"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="elena@company.com or elenavance"
              className="w-full rounded-lg border border-slate-700/90 bg-[#070B14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700/90 bg-[#070B14] px-3.5 py-2.5 pr-10 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-200"
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
          >
            {submitting ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800" />
          <span className="text-xs text-slate-500">or</span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={submitting}
          className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-800 disabled:opacity-50"
        >
          Continue with Google
        </button>

        <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
          <span>
            New client?{' '}
            <Link to="/register" className="font-medium text-blue-400 hover:text-blue-300">
              Register account
            </Link>
          </span>
          <Link to="/admin/login" className="text-slate-400 hover:text-slate-200">
            Admin Console
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
