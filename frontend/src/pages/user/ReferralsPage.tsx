import { useEffect, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { StatusIndicator } from '../../components/StatusBadge';
import type { ReferralEntry } from '../../types';

export function ReferralsPage() {
  const [data, setData] = useState<{
    referralCode: string;
    referredCount: number;
    approvedCount: number;
    referrals: ReferralEntry[];
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiRequest<{
      referralCode: string;
      referredCount: number;
      approvedCount: number;
      referrals: ReferralEntry[];
    }>('/api/user/referrals')
      .then(setData)
      .catch(() => {});
  }, []);

  const copyCode = async () => {
    if (!data?.referralCode) return;
    await navigator.clipboard.writeText(data.referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!data) {
    return <div className="h-48 animate-pulse rounded-xl border border-slate-800 bg-[#0C1322]" />;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <span className="text-xs text-slate-400">Your Referral Code</span>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="font-mono-tabular text-xl font-semibold text-blue-400">
              {data.referralCode}
            </span>
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <span className="text-xs text-slate-400">Total Referred Registrations</span>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-100">
            {data.referredCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <span className="text-xs text-slate-400">Approved Referrals</span>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-emerald-400">
            {data.approvedCount}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
        <h2 className="mb-4 text-base font-semibold text-slate-100">Referred Accounts</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="pb-2.5 font-medium">User ID</th>
                <th className="pb-2.5 font-medium">Username</th>
                <th className="pb-2.5 font-medium">Registered</th>
                <th className="pb-2.5 font-medium">Registration Status</th>
                <th className="pb-2.5 font-medium">Account Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.referrals.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 font-mono-tabular text-xs text-slate-200">{r.userCode}</td>
                  <td className="py-3 text-xs text-slate-300">@{r.username}</td>
                  <td className="py-3 font-mono-tabular text-xs text-slate-400">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3">
                    <StatusIndicator label={r.registrationStatus} />
                  </td>
                  <td className="py-3">
                    <StatusIndicator label={r.accountStatus} />
                  </td>
                </tr>
              ))}
              {data.referrals.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-400">
                    No referred accounts yet. Share your referral code during registration.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
