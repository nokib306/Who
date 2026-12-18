import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Check, X } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/api';
import { StatusIndicator } from '../../components/StatusBadge';
import { ConfirmModal } from '../../components/ConfirmModal';
import type { RegistrationRequestItem } from '../../types';

const STATUS_TABS = ['Pending', 'Approved', 'Rejected', 'All'] as const;

export function AdminRegistrationsPage() {
  const [statusTab, setStatusTab] = useState<(typeof STATUS_TABS)[number]>('Pending');
  const [q, setQ] = useState('');
  const [items, setItems] = useState<RegistrationRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<RegistrationRequestItem | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ pageSize: '50' });
      if (statusTab !== 'All') params.set('status', statusTab);
      if (q.trim()) params.set('q', q.trim());

      const res = await apiRequest<{ items: RegistrationRequestItem[] }>(
        `/api/admin/registrations?${params.toString()}`,
      );
      setItems(res.items);
    } catch (err) {
      setBanner({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Failed to load registration requests.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusTab, q]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleApprove = async (item: RegistrationRequestItem) => {
    try {
      const res = await apiRequest<{ message: string }>(`/api/admin/registrations/${item.id}/approve`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setBanner({ ok: true, text: res.message });
      await loadRequests();
    } catch (err) {
      setBanner({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Approval failed.',
      });
    }
  };

  const handleReject = async (reason?: string) => {
    if (!rejectTarget) return;
    setModalLoading(true);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/admin/registrations/${rejectTarget.id}/reject`,
        {
          method: 'POST',
          body: JSON.stringify({ rejectionReason: reason || 'Declined by administrator.' }),
        },
      );
      setBanner({ ok: true, text: res.message });
      setRejectTarget(null);
      await loadRequests();
    } catch (err) {
      setBanner({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Rejection failed.',
      });
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {banner && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs ${
            banner.ok
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {banner.text}
        </div>
      )}

      <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#070B14] p-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusTab === tab ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search applicant..."
              className="w-full rounded-lg border border-slate-700 bg-[#070B14] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="pb-3 font-medium">User ID</th>
                <th className="pb-3 font-medium">Applicant</th>
                <th className="pb-3 font-medium">Email</th>
                <th className="pb-3 font-medium">Submitted</th>
                <th className="pb-3 font-medium">Decision Status</th>
                <th className="pb-3 font-medium">Notes / Reason</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                    Loading registration requests...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                    No {statusTab === 'All' ? '' : statusTab.toLowerCase()} registration requests found.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/20">
                    <td className="py-3 font-mono-tabular text-xs text-slate-200 whitespace-nowrap">
                      <Link to={`/admin/users/${item.userId}`} className="text-blue-400 hover:underline">
                        {item.userCode}
                      </Link>
                    </td>
                    <td className="py-3 text-xs">
                      <span className="font-medium text-slate-100">
                        {item.firstName} {item.lastName}
                      </span>
                      <span className="block text-slate-400">@{item.username}</span>
                    </td>
                    <td className="py-3 text-xs text-slate-300">{item.email}</td>
                    <td className="py-3 font-mono-tabular text-xs text-slate-400 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3">
                      <StatusIndicator label={item.status} />
                    </td>
                    <td className="py-3 text-xs text-slate-400 max-w-xs truncate">
                      {item.rejectionReason || item.notes || '—'}
                    </td>
                    <td className="py-3 text-right">
                      {item.status === 'Pending' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleApprove(item)}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-500"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectTarget(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <Link
                          to={`/admin/users/${item.userId}`}
                          className="text-xs font-medium text-blue-400 hover:text-blue-300"
                        >
                          View Profile
                        </Link>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title={`Reject Registration — ${rejectTarget?.userCode}`}
        description={`Record a rejection reason for ${rejectTarget?.firstName} ${rejectTarget?.lastName}.`}
        confirmLabel="Reject Application"
        confirmTone="rose"
        requireTextInput
        inputLabel="Rejection Reason"
        inputPlaceholder="State the reason for rejection..."
        loading={modalLoading}
        onCancel={() => setRejectTarget(null)}
        onConfirm={handleReject}
      />
    </div>
  );
}
