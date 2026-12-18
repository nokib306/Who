import React, { useEffect, useState } from 'react';
import { ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { StatusIndicator } from '../../components/StatusBadge';
import type { KycStatus, KycSubmission } from '../../types';

export function KycPage() {
  const { refreshAuth } = useAuth();
  const [kycStatus, setKycStatus] = useState<KycStatus>('Not Submitted');
  const [submission, setSubmission] = useState<KycSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    documentType: 'Passport',
    documentNumberLast4: '',
    issuingCountry: '',
    dateOfBirth: '',
    residentialAddress: '',
  });

  useEffect(() => {
    apiRequest<{ kycStatus: KycStatus; submission: KycSubmission | null }>('/api/user/kyc')
      .then((res) => {
        setKycStatus(res.kycStatus);
        setSubmission(res.submission);
        if (res.submission) {
          setForm({
            documentType: res.submission.documentType,
            documentNumberLast4: res.submission.documentNumberLast4,
            issuingCountry: res.submission.issuingCountry,
            dateOfBirth: res.submission.dateOfBirth,
            residentialAddress: res.submission.residentialAddress,
          });
        }
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Unable to load KYC status.');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string; kycStatus: KycStatus; submission: KycSubmission }>(
        '/api/user/kyc',
        {
          method: 'POST',
          body: JSON.stringify(form),
        },
      );
      setKycStatus(res.kycStatus);
      setSubmission(res.submission);
      setSuccess(res.message);
      await refreshAuth();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit KYC details.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="h-48 animate-pulse rounded-xl border border-slate-800 bg-[#0C1322]" />;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <section className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-blue-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-100">Identity Verification (KYC)</h2>
              <p className="text-xs text-slate-400">
                Verification records are stored in PostgreSQL and reviewed by platform administrators.
              </p>
            </div>
          </div>
          <StatusIndicator label={kycStatus} />
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {submission && (
          <div className="mt-4 rounded-lg border border-slate-800 bg-[#070B14] p-4 text-xs text-slate-300">
            Latest submission recorded on{' '}
            <span className="font-mono-tabular text-slate-100">
              {new Date(submission.updatedAt).toLocaleString()}
            </span>{' '}
            · Document: {submission.documentType} (ending in {submission.documentNumberLast4})
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Document Type</label>
              <select
                value={form.documentType}
                onChange={(e) => setForm({ ...form, documentType: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              >
                <option value="Passport">Passport</option>
                <option value="National ID">National ID</option>
                <option value="Drivers License">Driver&apos;s License</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Document Last 4 Characters
              </label>
              <input
                type="text"
                required
                maxLength={8}
                value={form.documentNumberLast4}
                onChange={(e) => setForm({ ...form, documentNumberLast4: e.target.value })}
                placeholder="4821"
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 font-mono-tabular text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Issuing Country</label>
              <input
                type="text"
                required
                value={form.issuingCountry}
                onChange={(e) => setForm({ ...form, issuingCountry: e.target.value })}
                placeholder="United Kingdom"
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Date of Birth</label>
              <input
                type="date"
                required
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 font-mono-tabular text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Residential Address</label>
            <textarea
              rows={2}
              required
              value={form.residentialAddress}
              onChange={(e) => setForm({ ...form, residentialAddress: e.target.value })}
              placeholder="221B Baker Street, London NW1 6XE"
              className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || kycStatus === 'Verified'}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {kycStatus === 'Verified'
              ? 'Identity Verified'
              : submitting
                ? 'Submitting...'
                : 'Submit KYC Verification'}
          </button>
        </form>
      </section>
    </div>
  );
}
