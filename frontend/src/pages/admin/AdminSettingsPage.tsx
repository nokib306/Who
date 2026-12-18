import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/api';
import type { SystemSettingsMap } from '../../types';

export function AdminSettingsPage() {
  const [allowPublicRegistration, setAllowPublicRegistration] = useState(true);
  const [requireAdminApproval, setRequireAdminApproval] = useState(false);
  const [bannerEnabled, setBannerEnabled] = useState(true);
  const [bannerMessage, setBannerMessage] = useState('');
  const [sessionTtlHours, setSessionTtlHours] = useState(24);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    apiRequest<{ settings: SystemSettingsMap }>('/api/admin/settings')
      .then((res) => {
        const s = res.settings;
        setAllowPublicRegistration(s.registration_policy?.allowPublicRegistration ?? true);
        setRequireAdminApproval(s.registration_policy?.requireAdminApproval ?? false);
        setBannerEnabled(s.platform_notice?.bannerEnabled ?? true);
        setBannerMessage(s.platform_notice?.bannerMessage ?? '');
        setSessionTtlHours(s.security_policy?.sessionTtlHours ?? 24);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          allowPublicRegistration,
          requireAdminApproval,
          bannerEnabled,
          bannerMessage,
          sessionTtlHours: Number(sessionTtlHours),
        }),
      });
      setFeedback({ ok: true, text: res.message });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Unable to update settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-56 animate-pulse rounded-xl border border-slate-800 bg-[#0C1322]" />;
  }

  return (
    <div className="max-w-2xl rounded-xl border border-slate-800/90 bg-[#0C1322] p-6 space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-100">Platform Governance Settings</h2>
        <p className="mt-1 text-xs text-slate-400">
          Changes persist in PostgreSQL and apply immediately across registration and security layers.
        </p>
      </div>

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

      <form onSubmit={handleSave} className="space-y-5">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={allowPublicRegistration}
            onChange={(e) => setAllowPublicRegistration(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-600 bg-[#070B14] text-blue-600"
          />
          <div>
            <span className="block text-sm font-medium text-slate-100">Allow Public Registration</span>
            <span className="block text-xs text-slate-400">
              When disabled, new public signups at /register are paused while existing accounts remain unaffected.
            </span>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={requireAdminApproval}
            onChange={(e) => setRequireAdminApproval(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-600 bg-[#070B14] text-blue-600"
          />
          <div>
            <span className="block text-sm font-medium text-slate-100">Require Manual Admin Approval</span>
            <span className="block text-xs text-slate-400">
              When unchecked, new users are approved and activated automatically on signup. Turn on to hold new registrations in the Pending queue.
            </span>
          </div>
        </label>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Session Expiration Window (Hours)
          </label>
          <input
            type="number"
            min={1}
            max={168}
            value={sessionTtlHours}
            onChange={(e) => setSessionTtlHours(Number(e.target.value))}
            className="w-40 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 font-mono-tabular text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={bannerEnabled}
            onChange={(e) => setBannerEnabled(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-600 bg-[#070B14] text-blue-600"
          />
          <div>
            <span className="block text-sm font-medium text-slate-100">Show Demonstration Notice</span>
            <span className="block text-xs text-slate-400">
              Enforces clear demonstration disclosures on simulated trading screens.
            </span>
          </div>
        </label>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">Notice Text</label>
          <textarea
            rows={3}
            value={bannerMessage}
            onChange={(e) => setBannerMessage(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {saving ? 'Saving Settings...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
