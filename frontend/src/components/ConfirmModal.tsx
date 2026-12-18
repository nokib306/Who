import React, { useState } from 'react';
import { X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  confirmTone?: 'blue' | 'rose' | 'amber' | 'emerald';
  requireTextInput?: boolean;
  inputLabel?: string;
  inputPlaceholder?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: (inputValue?: string) => void | Promise<void>;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  confirmTone = 'blue',
  requireTextInput = false,
  inputLabel,
  inputPlaceholder,
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const [textValue, setTextValue] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const toneClasses: Record<string, string> = {
    blue: 'bg-blue-600 hover:bg-blue-500 text-white',
    rose: 'bg-rose-600 hover:bg-rose-500 text-white',
    amber: 'bg-amber-600 hover:bg-amber-500 text-white',
    emerald: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requireTextInput && textValue.trim().length < 3) {
      setError('Please enter at least 3 characters.');
      return;
    }
    setError('');
    await onConfirm(textValue.trim());
    setTextValue('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-800 bg-[#0C1322] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h3 id="modal-title" className="text-lg font-semibold text-slate-100">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-slate-400">{description}</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {requireTextInput && (
            <div>
              {inputLabel && (
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {inputLabel}
                </label>
              )}
              <textarea
                rows={3}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder={inputPlaceholder}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
              {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="rounded-lg border border-slate-700 bg-transparent px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${toneClasses[confirmTone]}`}
            >
              {loading ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
