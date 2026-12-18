import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../../services/api';
import type { AuditLogItem } from '../../types';

const ACTION_FILTERS = [
  'ALL',
  'REGISTRATION_SUBMITTED',
  'REGISTRATION_APPROVED',
  'REGISTRATION_REJECTED',
  'USER_UPDATED',
  'ACCOUNT_ACTIVATED',
  'ACCOUNT_DEACTIVATED',
  'ACCOUNT_SUSPENDED',
  'USER_DELETED',
  'PASSWORD_CHANGED',
  'SETTINGS_UPDATED',
  'ADMIN_BOOTSTRAPPED',
];

export function AdminAuditLogsPage() {
  const [items, setItems] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('ALL');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const pageSize = 20;

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (actionFilter !== 'ALL') params.set('action', actionFilter);
      if (q.trim()) params.set('q', q.trim());

      const res = await apiRequest<{ items: AuditLogItem[]; total: number }>(
        `/api/admin/audit-logs?${params.toString()}`,
      );
      setItems(res.items);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, q]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          aria-label="Filter by audit action"
          value={actionFilter}
          onChange={(e) => {
            setPage(1);
            setActionFilter(e.target.value);
          }}
          className="rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
        >
          {ACTION_FILTERS.map((act) => (
            <option key={act} value={act}>
              {act === 'ALL' ? 'All Actions' : act}
            </option>
          ))}
        </select>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search action or entity ID..."
            className="w-full rounded-lg border border-slate-700 bg-[#070B14] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="pb-3 font-medium">Timestamp</th>
              <th className="pb-3 font-medium">Action</th>
              <th className="pb-3 font-medium">Actor</th>
              <th className="pb-3 font-medium">Target</th>
              <th className="pb-3 font-medium">IP Address</th>
              <th className="pb-3 font-medium">Metadata</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  Loading audit logs...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  No audit log entries match your filter.
                </td>
              </tr>
            ) : (
              items.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/20">
                  <td className="py-3 font-mono-tabular text-slate-400 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3 font-mono-tabular font-medium text-slate-100 whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="py-3 text-slate-300 whitespace-nowrap">
                    {log.actor ? `${log.actor.userCode} (@${log.actor.username})` : 'System'}
                  </td>
                  <td className="py-3 text-slate-300 whitespace-nowrap">
                    {log.target ? `${log.target.userCode} (@${log.target.username})` : log.entityId?.slice(0, 8) || '—'}
                  </td>
                  <td className="py-3 font-mono-tabular text-slate-400 whitespace-nowrap">
                    {log.ipAddress || '—'}
                  </td>
                  <td className="py-3 font-mono-tabular text-slate-400 max-w-sm truncate">
                    {JSON.stringify(log.metadata)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
        <span>
          Total entries: <strong className="font-mono-tabular text-slate-200">{total}</strong>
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
  );
}
