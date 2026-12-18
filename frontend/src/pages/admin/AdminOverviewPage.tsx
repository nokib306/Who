import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Users, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { StatusIndicator } from '../../components/StatusBadge';
import type { AdminOverviewStats, AuditLogItem, RegistrationRequestItem } from '../../types';

export function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [pending, setPending] = useState<RegistrationRequestItem[]>([]);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{
      stats: AdminOverviewStats;
      recentPending: RegistrationRequestItem[];
      recentAuditLogs: AuditLogItem[];
    }>('/api/admin/overview')
      .then((res) => {
        setStats(res.stats);
        setPending(res.recentPending);
        setLogs(res.recentAuditLogs);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return <div className="h-56 animate-pulse rounded-xl border border-slate-800 bg-[#0C1322]" />;
  }

  const statCards = [
    { label: 'Total Users', value: stats.totalUsers, icon: Users, tone: 'text-slate-100' },
    { label: 'Pending Users', value: stats.pendingUsers, icon: Clock, tone: 'text-amber-300' },
    { label: 'Approved Users', value: stats.approvedUsers, icon: CheckCircle2, tone: 'text-emerald-400' },
    { label: 'Rejected Users', value: stats.rejectedUsers, icon: XCircle, tone: 'text-rose-400' },
  ];

  return (
    <div className="space-y-6">
      {/* Primary Database Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{card.label}</span>
                <Icon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </div>
              <p className={`mt-2.5 font-mono-tabular text-3xl font-semibold ${card.tone}`}>
                {card.value}
              </p>
            </div>
          );
        })}
      </section>

      <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] px-5 py-3.5 flex flex-wrap items-center gap-6 text-xs text-slate-400">
        <span>
          Active Accounts: <strong className="font-mono-tabular text-emerald-400">{stats.activeUsers}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Suspended Accounts: <strong className="font-mono-tabular text-rose-400">{stats.suspendedUsers}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Deactivated Accounts: <strong className="font-mono-tabular text-slate-200">{stats.deactivatedUsers}</strong>
        </span>
      </div>

      {/* Pending Registrations + Recent Audit Logs */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">Pending Registration Queue</h2>
            <Link
              to="/admin/registrations"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              <span>Review All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-800/70">
            {pending.map((req) => (
              <div key={req.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-100 truncate">
                    {req.firstName} {req.lastName}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    <span className="font-mono-tabular">{req.userCode}</span> · @{req.username} · {req.email}
                  </p>
                </div>
                <Link
                  to={`/admin/users/${req.userId}`}
                  className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 shrink-0"
                >
                  Inspect
                </Link>
              </div>
            ))}
            {pending.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">
                No pending registration requests at this time.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">Recent Administrative Activity</h2>
            <Link
              to="/admin/activity-logs"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              <span>Full Audit Log</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-800/70">
            {logs.map((log) => (
              <div key={log.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div>
                  <span className="font-mono-tabular font-medium text-slate-200">{log.action}</span>
                  <span className="block text-slate-500">
                    {log.entityType} {log.entityId ? `· ${log.entityId.slice(0, 8)}...` : ''}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <StatusIndicator label={log.action.includes('REJECT') || log.action.includes('SUSPEND') || log.action.includes('DELETE') ? 'Failed' : 'Completed'} />
                  <span className="mt-1 block font-mono-tabular text-[11px] text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
            {logs.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">No audit entries recorded yet.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
