import { Info } from 'lucide-react';

export function DemoBanner({ context }: { context?: string }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-blue-500/25 bg-blue-500/10 px-4 py-3 text-xs text-blue-200">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
      <p className="leading-relaxed">
        <span className="font-semibold text-blue-100">Demonstration Mode:</span>{' '}
        {context ||
          'Displayed balances, market prices, order executions, strategy metrics, and wallet movements are simulated for workspace evaluation and do not represent verified live financial activity or guaranteed returns.'}
      </p>
    </div>
  );
}
