import { CheckCircle2, Clock, ShieldAlert, XCircle, Ban, AlertTriangle } from 'lucide-react';

type StatusTone = 'emerald' | 'amber' | 'rose' | 'slate' | 'blue';

const TONE_MAP: Record<StatusTone, string> = {
  emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  amber: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
  rose: 'text-rose-400 bg-rose-500/10 border-rose-500/25',
  slate: 'text-slate-300 bg-slate-800/70 border-slate-700/80',
  blue: 'text-blue-300 bg-blue-500/10 border-blue-500/25',
};

export function StatusIndicator({ label }: { label: string }) {
  let tone: StatusTone = 'slate';
  let Icon = Clock;

  switch (label) {
    case 'Approved':
    case 'Active':
    case 'Verified':
    case 'Completed':
      tone = 'emerald';
      Icon = CheckCircle2;
      break;
    case 'Pending':
    case 'Pending Review':
    case 'Processing':
      tone = 'amber';
      Icon = Clock;
      break;
    case 'Rejected':
    case 'Suspended':
    case 'Failed':
      tone = 'rose';
      Icon = XCircle;
      break;
    case 'Deactivated':
      tone = 'slate';
      Icon = Ban;
      break;
    case 'Requires Action':
      tone = 'amber';
      Icon = AlertTriangle;
      break;
    case 'Demonstration Mode':
      tone = 'blue';
      Icon = ShieldAlert;
      break;
    default:
      tone = 'slate';
      Icon = Clock;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${TONE_MAP[tone]}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
