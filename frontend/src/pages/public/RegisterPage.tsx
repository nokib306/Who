import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { apiRequest, ApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { signInWithGooglePopup, syncUserProfileToFirestore } from '../../lib/firebase';
import type { AuthUser } from '../../types';

export function RegisterPage() {
  const navigate = useNavigate();
  const { setAuthUser } = useAuth();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    referralCode: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const hasMinLen = form.password.length >= 8;
  const hasUpper = /[A-Z]/.test(form.password);
  const hasLower = /[a-z]/.test(form.password);
  const hasNum = /[0-9]/.test(form.password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        ...(form.referralCode.trim() ? { referralCode: form.referralCode.trim() } : {}),
      };
      const res = await apiRequest<{ user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthUser(res.user);
      if (res.user.registrationStatus === 'Approved' && res.user.accountStatus === 'Active') {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/pending', { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to complete registration. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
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
        setError(err.message);
      } else {
        setError('Google registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="w-full max-w-lg rounded-xl border border-slate-800/90 bg-[#0C1322] p-6 sm:p-8 shadow-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Create Your Fortora Account
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            New registrations undergo administrator verification before workspace activation.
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="firstName" className="mb-1.5 block text-xs font-medium text-slate-300">
                First Name
              </label>
              <input
                id="firstName"
                type="text"
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                placeholder="Elena"
                className="w-full rounded-lg border border-slate-700/90 bg-[#070B14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lastName" className="mb-1.5 block text-xs font-medium text-slate-300">
                Last Name
              </label>
              <input
                id="lastName"
                type="text"
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                placeholder="Vance"
                className="w-full rounded-lg border border-slate-700/90 bg-[#070B14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="username" className="mb-1.5 block text-xs font-medium text-slate-300">
              Username
            </label>
            <input
              id="username"
              type="text"
              required
              autoComplete="username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="elenavance"
              className="w-full rounded-lg border border-slate-700/90 bg-[#070B14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">Letters, numbers, and underscores only (3–32 chars).</p>
          </div>

          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="elena@company.com"
              className="w-full rounded-lg border border-slate-700/90 bg-[#070B14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-slate-300">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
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

            <div>
              <label htmlFor="confirmPassword" className="mb-1.5 block text-xs font-medium text-slate-300">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="w-full rounded-lg border border-slate-700/90 bg-[#070B14] px-3.5 py-2.5 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-[#070B14] p-3 text-xs">
            {[
              { ok: hasMinLen, label: '8+ characters' },
              { ok: hasUpper, label: 'Uppercase letter' },
              { ok: hasLower, label: 'Lowercase letter' },
              { ok: hasNum, label: 'At least 1 number' },
            ].map((rule) => (
              <div
                key={rule.label}
                className={`flex items-center gap-1.5 ${rule.ok ? 'text-emerald-400' : 'text-slate-500'}`}
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{rule.label}</span>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="referralCode" className="mb-1.5 block text-xs font-medium text-slate-300">
              Referral Code <span className="text-slate-500">(Optional)</span>
            </label>
            <input
              id="referralCode"
              type="text"
              value={form.referralCode}
              onChange={(e) => setForm({ ...form, referralCode: e.target.value })}
              placeholder="FAT-XXXX"
              className="w-full rounded-lg border border-slate-700/90 bg-[#070B14] px-3.5 py-2.5 font-mono-tabular text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800" />
          <span className="text-xs text-slate-500">or</span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={submitting}
          className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-800 disabled:opacity-50"
        >
          Continue with Google
        </button>

        <p className="mt-5 text-center text-xs text-slate-400">
          Already have an approved account?{' '}
          <Link to="/login" className="font-medium text-blue-400 hover:text-blue-300">
            Sign in here
          </Link>
        </p>
      </div>
    </PublicLayout>
  );
}
