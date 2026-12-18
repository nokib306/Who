import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/api';
import { StatusIndicator } from '../../components/StatusBadge';
import { ConfirmModal } from '../../components/ConfirmModal';
import type { AuditLogItem, AuthUser, KycSubmission, RegistrationRequestItem } from '../../types';

export function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [detail, setDetail] = useState<{
    user: AuthUser & { activeSessions: number };
    registrationRequest: RegistrationRequestItem | null;
    kycSubmission: KycSubmission | null;
    auditLogs: AuditLogItem[];
  } | null>(null);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    country: '',
    phone: '',
    timezone: 'UTC',
    kycStatus: 'Not Submitted',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [modalType, setModalType] = useState<'reject' | 'delete' | null>(null);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiRequest<{
        user: AuthUser & { activeSessions: number };
        registrationRequest: RegistrationRequestItem | null;
        kycSubmission: KycSubmission | null;
        auditLogs: AuditLogItem[];
      }>(`/api/admin/users/${id}`);
      setDetail(res);
      setForm({
        firstName: res.user.firstName,
        lastName: res.user.lastName,
        country: res.user.country || '',
        phone: res.user.phone || '',
        timezone: res.user.timezone || 'UTC',
        kycStatus: res.user.kycStatus,
      });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Unable to load user profile.',
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>(`/api/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      setFeedback({ ok: true, text: res.message });
      await loadDetail();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Update failed.',
      });
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (endpoint: string, body?: Record<string, unknown>) => {
    try {
      const res = await apiRequest<{ message: string }>(endpoint, {
        method: 'POST',
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setFeedback({ ok: true, text: res.message });
      await loadDetail();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Action failed.',
      });
    }
  };

  const handleModalConfirm = async (reason?: string) => {
    if (!id || !modalType) return;
    try {
      if (modalType === 'reject') {
        await runAction(`/api/admin/registrations/${id}/reject`, {
          rejectionReason: reason || 'Declined by administrator.',
        });
        setModalType(null);
      } else {
        await apiRequest(`/api/admin/users/${id}`, { method: 'DELETE' });
        navigate('/admin/users', { replace: true });
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Operation failed.',
      });
      setModalType(null);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-slate-800 bg-[#0C1322]" />;
  }

  if (!detail) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0C1322] p-6 text-sm text-slate-300">
        User account not found.
      </div>
    );
  }

  const { user, registrationRequest, kycSubmission, auditLogs } = detail;

  return (
    <div className="space-y-6">
      <Link
        to="/admin/users"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to User Directory</span>
      </Link>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-xs ${
            feedback.ok
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Header + Governance Controls */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-semibold text-slate-100">
                {user.firstName} {user.lastName}
              </h2>
              <span className="font-mono-tabular text-xs text-blue-400">{user.userCode}</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              @{user.username} · {user.email} · Roles: {user.roles.join(', ')} · Active Sessions:{' '}
              <span className="font-mono-tabular text-slate-200">{user.activeSessions}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusIndicator label={user.registrationStatus} />
            <StatusIndicator label={user.accountStatus} />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {user.registrationStatus !== 'Approved' && (
            <button
              type="button"
              onClick={() => runAction(`/api/admin/registrations/${user.id}/approve`)}
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500"
            >
              Approve &amp; Activate
            </button>
          )}
          {user.registrationStatus !== 'Rejected' && (
            <button
              type="button"
              onClick={() => setModalType('reject')}
              className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              Reject Registration
            </button>
          )}
          {user.registrationStatus === 'Approved' && user.accountStatus !== 'Active' && (
            <button
              type="button"
              onClick={() => runAction(`/api/admin/users/${user.id}/activate`)}
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500"
            >
              Activate Account
            </button>
          )}
          {user.accountStatus !== 'Deactivated' && (
            <button
              type="button"
              onClick={() => runAction(`/api/admin/users/${user.id}/deactivate`)}
              className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              Deactivate
            </button>
          )}
          {user.accountStatus !== 'Suspended' && (
            <button
              type="button"
              onClick={() => runAction(`/api/admin/users/${user.id}/suspend`)}
              className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
            >
              Suspend Account
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalType('delete')}
            className="ml-auto rounded-lg border border-rose-500/35 px-3.5 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/15"
          >
            Delete Account
          </button>
        </div>

        {registrationRequest?.rejectionReason && (
          <div className="mt-4 rounded-lg border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-200">
            <strong>Rejection Reason:</strong> {registrationRequest.rejectionReason}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Edit Permitted Profile Info */}
        <section className="xl:col-span-6 rounded-xl border border-slate-800/90 bg-[#0C1322] p-6">
          <h3 className="mb-4 text-base font-semibold text-slate-100">Edit Permitted User Fields</h3>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">First Name</label>
                <input
                  type="text"
                  required
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Last Name</label>
                <input
                  type="text"
                  required
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Country</label>
                <input
                  type="text"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Timezone</label>
                <input
                  type="text"
                  value={form.timezone}
                  onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">KYC Status</label>
                <select
                  value={form.kycStatus}
                  onChange={(e) => setForm({ ...form, kycStatus: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Not Submitted">Not Submitted</option>
                  <option value="Pending Review">Pending Review</option>
                  <option value="Verified">Verified</option>
                  <option value="Requires Action">Requires Action</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {saving ? 'Saving Changes...' : 'Save User Changes'}
            </button>
          </form>

          {kycSubmission && (
            <div className="mt-6 border-t border-slate-800 pt-4 text-xs text-slate-300 space-y-1">
              <p className="font-semibold text-slate-200">KYC Submission Record</p>
              <p>
                {kycSubmission.documentType} (••••{kycSubmission.documentNumberLast4}) ·{' '}
                {kycSubmission.issuingCountry} · DOB: {kycSubmission.dateOfBirth}
              </p>
              <p className="text-slate-400">{kycSubmission.residentialAddress}</p>
            </div>
          )}
        </section>

        {/* User Audit History */}
        <section className="xl:col-span-6 rounded-xl border border-slate-800/90 bg-[#0C1322] p-6">
          <h3 className="mb-4 text-base font-semibold text-slate-100">Account Audit History</h3>
          <div className="divide-y divide-slate-800/70">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular font-medium text-slate-200">{log.action}</span>
                  <span className="font-mono-tabular text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-0.5 text-slate-400">
                  IP: {log.ipAddress || 'internal'} · {JSON.stringify(log.metadata)}
                </p>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">No audit entries for this user.</p>
            )}
          </div>
        </section>
      </div>

      <ConfirmModal
        open={Boolean(modalType)}
        title={modalType === 'reject' ? 'Reject Registration' : 'Delete User Account'}
        description={
          modalType === 'reject'
            ? 'Provide a clear reason for rejecting this registration request.'
            : `Permanently delete ${user.firstName} ${user.lastName} (${user.userCode})?`
        }
        confirmLabel={modalType === 'reject' ? 'Confirm Rejection' : 'Delete Permanently'}
        confirmTone="rose"
        requireTextInput={modalType === 'reject'}
        inputLabel="Rejection Reason"
        onCancel={() => setModalType(null)}
        onConfirm={handleModalConfirm}
      />
    </div>
  );
}
