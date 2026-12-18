import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import { apiRequest, ApiError, setCsrfToken } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { StatusIndicator } from '../../components/StatusBadge';
import type { AuthUser, UserSessionItem } from '../../types';

export function SettingsPage() {
  const { user, refreshAuth, setAuthUser } = useAuth();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    country: user?.country || '',
    phone: user?.phone || '',
    timezone: user?.timezone || 'UTC',
  });
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [sessions, setSessions] = useState<UserSessionItem[]>([]);

  useEffect(() => {
    apiRequest<{ profile: AuthUser }>('/api/user/profile')
      .then((res) => {
        setProfileForm({
          firstName: res.profile.firstName,
          lastName: res.profile.lastName,
          country: res.profile.country || '',
          phone: res.profile.phone || '',
          timezone: res.profile.timezone || 'UTC',
        });
      })
      .catch(() => {});

    apiRequest<{ sessions: UserSessionItem[] }>('/api/user/sessions')
      .then((res) => setSessions(res.sessions))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ message: string; profile: AuthUser }>('/api/user/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });
      setProfileMsg({ ok: true, text: res.message });
      await refreshAuth();
    } catch (err) {
      setProfileMsg({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setSavingPw(true);
    try {
      await apiRequest<{ message: string; reauthenticationRequired: boolean }>(
        '/api/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify(pwForm),
        },
      );
      setCsrfToken(null);
      setAuthUser(null);
      navigate('/login', { replace: true });
    } catch (err) {
      setPwMsg({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Unable to change password.',
      });
    } finally {
      setSavingPw(false);
    }
  };

  const revokeSession = async (id: string) => {
    try {
      await apiRequest(`/api/user/sessions/${id}`, { method: 'DELETE' });
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch {
      // Ignore error
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Account Summary */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 text-xs">
          <div>
            <span className="text-slate-500 block">Unique User ID</span>
            <span className="mt-1 block font-mono-tabular text-sm font-medium text-slate-100">
              {user?.userCode}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Username</span>
            <span className="mt-1 block text-sm text-slate-200">@{user?.username}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Email</span>
            <span className="mt-1 block text-sm text-slate-200 truncate">{user?.email}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Account Status</span>
            <div className="mt-1">
              <StatusIndicator label={user?.accountStatus || 'Active'} />
            </div>
          </div>
        </div>
      </section>

      {/* Profile Editor */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-6">
        <h2 className="text-base font-semibold text-slate-100">Profile Details</h2>
        <p className="mt-1 text-xs text-slate-400">
          Updates are saved directly to your PostgreSQL account record.
        </p>

        {profileMsg && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs ${
              profileMsg.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {profileMsg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            <span>{profileMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">First Name</label>
              <input
                type="text"
                required
                value={profileForm.firstName}
                onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Last Name</label>
              <input
                type="text"
                required
                value={profileForm.lastName}
                onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Country</label>
              <input
                type="text"
                value={profileForm.country}
                onChange={(e) => setProfileForm({ ...profileForm, country: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Phone</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Timezone</label>
              <select
                value={profileForm.timezone}
                onChange={(e) => setProfileForm({ ...profileForm, timezone: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              >
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York</option>
                <option value="Europe/London">Europe/London</option>
                <option value="Europe/Zurich">Europe/Zurich</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </section>

      {/* Password Management */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-6">
        <h2 className="text-base font-semibold text-slate-100">Change Password</h2>
        <p className="mt-1 text-xs text-slate-400">
          Changing your password revokes all active sessions across devices and requires signing back in.
        </p>

        {pwMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4" />
            <span>{pwMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Current Password</label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">New Password</label>
            <input
              type="password"
              required
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Confirm New Password</label>
            <input
              type="password"
              required
              value={pwForm.confirmNewPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmNewPassword: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={savingPw}
              className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-800 disabled:opacity-50"
            >
              {savingPw ? 'Updating Password...' : 'Update Password & Sign Out'}
            </button>
          </div>
        </form>
      </section>

      {/* Active Sessions */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-6">
        <h2 className="mb-4 text-base font-semibold text-slate-100">Active Sessions</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2.5 font-medium">IP Address</th>
                <th className="pb-2.5 font-medium">Client Agent</th>
                <th className="pb-2.5 font-medium">Last Active</th>
                <th className="pb-2.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 font-mono-tabular text-slate-200">
                    {s.ipAddress || 'Unknown'} {s.isCurrent ? '(Current)' : ''}
                  </td>
                  <td className="py-3 text-slate-400 max-w-xs truncate">{s.userAgent || 'Browser'}</td>
                  <td className="py-3 font-mono-tabular text-slate-400">
                    {new Date(s.lastSeenAt).toLocaleString()}
                  </td>
                  <td className="py-3 text-right">
                    {!s.isCurrent && (
                      <button
                        type="button"
                        onClick={() => revokeSession(s.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-rose-400 hover:bg-slate-800"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Revoke</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
