import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye, Check, X, ShieldBan, Power, Trash2 } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/api';
import { StatusIndicator } from '../../components/StatusBadge';
import { ConfirmModal } from '../../components/ConfirmModal';
import type { AdminUserRow } from '../../types';

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [regStatus, setRegStatus] = useState('');
  const [acctStatus, setAcctStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [bannerMsg, setBannerMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [modal, setModal] = useState<{
    type: 'reject' | 'delete' | 'suspend' | 'deactivate';
    user: AdminUserRow;
  } | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  const pageSize = 15;

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (q.trim()) params.set('q', q.trim());
      if (regStatus) params.set('registrationStatus', regStatus);
      if (acctStatus) params.set('accountStatus', acctStatus);

      const res = await apiRequest<{ items: AdminUserRow[]; total: number }>(
        `/api/admin/users?${params.toString()}`,
      );
      setUsers(res.items);
      setTotal(res.total);
    } catch (err) {
      setBannerMsg({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Failed to load users.',
      });
    } finally {
      setLoading(false);
    }
  }, [page, q, regStatus, acctStatus]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const runQuickAction = async (url: string, body?: Record<string, unknown>) => {
    try {
      const res = await apiRequest<{ message: string }>(url, {
        method: 'POST',
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setBannerMsg({ ok: true, text: res.message });
      await fetchUsers();
    } catch (err) {
      setBannerMsg({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Action failed.',
      });
    }
  };

  const handleModalConfirm = async (inputVal?: string) => {
    if (!modal) return;
    setModalLoading(true);
    try {
      if (modal.type === 'reject') {
        await apiRequest(`/api/admin/registrations/${modal.user.id}/reject`, {
          method: 'POST',
          body: JSON.stringify({ rejectionReason: inputVal || 'Registration declined.' }),
        });
        setBannerMsg({ ok: true, text: `Rejected ${modal.user.userCode}.` });
      } else if (modal.type === 'suspend') {
        await apiRequest(`/api/admin/users/${modal.user.id}/suspend`, { method: 'POST' });
        setBannerMsg({ ok: true, text: `Suspended ${modal.user.userCode}.` });
      } else if (modal.type === 'deactivate') {
        await apiRequest(`/api/admin/users/${modal.user.id}/deactivate`, { method: 'POST' });
        setBannerMsg({ ok: true, text: `Deactivated ${modal.user.userCode}.` });
      } else if (modal.type === 'delete') {
        await apiRequest(`/api/admin/users/${modal.user.id}`, { method: 'DELETE' });
        setBannerMsg({ ok: true, text: `Deleted ${modal.user.userCode}.` });
      }
      setModal(null);
      await fetchUsers();
    } catch (err) {
      setBannerMsg({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Operation failed.',
      });
      setModal(null);
    } finally {
      setModalLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-5">
      {bannerMsg && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs ${
            bannerMsg.ok
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {bannerMsg.text}
        </div>
      )}

      <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5 space-y-4">
        {/* Search & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              placeholder="Search ID, name, username, email..."
              className="w-full rounded-lg border border-slate-700 bg-[#070B14] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by registration status"
              value={regStatus}
              onChange={(e) => {
                setPage(1);
                setRegStatus(e.target.value);
              }}
              className="rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
            >
              <option value="">All Registration Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>

            <select
              aria-label="Filter by account status"
              value={acctStatus}
              onChange={(e) => {
                setPage(1);
                setAcctStatus(e.target.value);
              }}
              className="rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
            >
              <option value="">All Account Statuses</option>
              <option value="Inactive">Inactive</option>
              <option value="Active">Active</option>
              <option value="Deactivated">Deactivated</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="pb-3 font-medium">User ID</th>
                <th className="pb-3 font-medium">Full Name</th>
                <th className="pb-3 font-medium">Username</th>
                <th className="pb-3 font-medium">Email</th>
                <th className="pb-3 font-medium">Registration Date</th>
                <th className="pb-3 font-medium">Registration Status</th>
                <th className="pb-3 font-medium">Account Status</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                    Loading user directory...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-400">
                    No user accounts match the current filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-800/20">
                    <td className="py-3 font-mono-tabular text-xs text-slate-200 whitespace-nowrap">
                      {u.userCode}
                    </td>
                    <td className="py-3 text-xs font-medium text-slate-100 whitespace-nowrap">
                      {u.firstName} {u.lastName}
                      {u.roles.includes('admin') && (
                        <span className="ml-1.5 text-[11px] text-blue-400">(Admin)</span>
                      )}
                    </td>
                    <td className="py-3 text-xs text-slate-300">@{u.username}</td>
                    <td className="py-3 text-xs text-slate-300">{u.email}</td>
                    <td className="py-3 font-mono-tabular text-xs text-slate-400 whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3">
                      <StatusIndicator label={u.registrationStatus} />
                    </td>
                    <td className="py-3">
                      <StatusIndicator label={u.accountStatus} />
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Link
                          to={`/admin/users/${u.id}`}
                          title="View & Edit Profile"
                          className="rounded-md border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                        {u.registrationStatus === 'Pending' && (
                          <>
                            <button
                              type="button"
                              title="Approve Registration"
                              onClick={() => runQuickAction(`/api/admin/registrations/${u.id}/approve`)}
                              className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-1.5 text-emerald-400 hover:bg-emerald-500/20"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Reject Registration"
                              onClick={() => setModal({ type: 'reject', user: u })}
                              className="rounded-md border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-400 hover:bg-rose-500/20"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        {u.registrationStatus === 'Approved' && u.accountStatus !== 'Active' && (
                          <button
                            type="button"
                            title="Activate Account"
                            onClick={() => runQuickAction(`/api/admin/users/${u.id}/activate`)}
                            className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-1.5 text-emerald-400 hover:bg-emerald-500/20"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {u.registrationStatus === 'Approved' && u.accountStatus === 'Active' && (
                          <button
                            type="button"
                            title="Suspend Account"
                            onClick={() => setModal({ type: 'suspend', user: u })}
                            className="rounded-md border border-amber-500/30 bg-amber-500/10 p-1.5 text-amber-300 hover:bg-amber-500/20"
                          >
                            <ShieldBan className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Delete Account"
                          onClick={() => setModal({ type: 'delete', user: u })}
                          className="rounded-md border border-slate-700 p-1.5 text-rose-400 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
          <span>
            Showing {users.length} of <span className="font-mono-tabular text-slate-200">{total}</span> users
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-md border border-slate-700 px-3 py-1.5 hover:bg-slate-800 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="font-mono-tabular">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md border border-slate-700 px-3 py-1.5 hover:bg-slate-800 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(modal)}
        title={
          modal?.type === 'reject'
            ? `Reject ${modal.user.userCode}`
            : modal?.type === 'suspend'
              ? `Suspend ${modal.user.userCode}`
              : modal?.type === 'deactivate'
                ? `Deactivate ${modal.user.userCode}`
                : `Delete ${modal?.user.userCode}`
        }
        description={
          modal?.type === 'reject'
            ? `Decline registration for ${modal.user.firstName} ${modal.user.lastName} and record the reason.`
            : modal?.type === 'delete'
              ? `Permanently delete ${modal.user.firstName} ${modal.user.lastName} (${modal.user.email})? This action cannot be undone.`
              : `Immediately revoke active sessions and block workspace access for ${modal?.user.firstName} ${modal?.user.lastName}.`
        }
        confirmLabel={
          modal?.type === 'reject'
            ? 'Reject Registration'
            : modal?.type === 'delete'
              ? 'Delete Permanently'
              : 'Confirm Action'
        }
        confirmTone={modal?.type === 'suspend' ? 'amber' : 'rose'}
        requireTextInput={modal?.type === 'reject'}
        inputLabel="Rejection Reason"
        inputPlaceholder="Explain why this registration is declined..."
        loading={modalLoading}
        onCancel={() => setModal(null)}
        onConfirm={handleModalConfirm}
      />
    </div>
  );
}
