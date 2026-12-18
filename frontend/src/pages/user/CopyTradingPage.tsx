import { useState } from 'react';
import { DemoBanner } from '../../components/DemoBanner';
import { StatusIndicator } from '../../components/StatusBadge';
import { useDemoTrading } from '../../hooks/useDemoTrading';

const LEAD_STRATEGIES = [
  {
    id: 'lead-lin',
    handle: 'Clara Lin Quant',
    focus: 'Large-Cap Tech & Index ETFs',
    return90d: '+11.4%',
    drawdown: '5.1%',
    riskScore: '4 / 10',
    copiers: 412,
  },
  {
    id: 'lead-rossi',
    handle: 'Matteo Rossi Macro',
    focus: 'FX Majors & Precious Metals',
    return90d: '+6.8%',
    drawdown: '3.4%',
    riskScore: '3 / 10',
    copiers: 289,
  },
  {
    id: 'lead-keller',
    handle: 'Henrik Keller Digital',
    focus: 'BTC/USD & ETH/USD Spot Momentum',
    return90d: '+16.2%',
    drawdown: '11.8%',
    riskScore: '7 / 10',
    copiers: 530,
  },
];

export function CopyTradingPage() {
  const { copiedTraders, setCopyAllocation } = useDemoTrading();
  const [inputs, setInputs] = useState<Record<string, string>>({
    'lead-lin': '5000',
    'lead-rossi': '2500',
    'lead-keller': '3000',
  });

  return (
    <div className="space-y-6">
      <DemoBanner context="Copy Trading profiles and 90-day historical metrics are simulated for evaluation. Simulated returns are historical and never guaranteed." />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {LEAD_STRATEGIES.map((lead) => {
          const activeAlloc = copiedTraders[lead.id] || 0;
          return (
            <div
              key={lead.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0C1322] p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-100">{lead.handle}</h2>
                    <p className="text-xs text-slate-400">{lead.focus}</p>
                  </div>
                  <StatusIndicator label={activeAlloc > 0 ? 'Active' : 'Inactive'} />
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-800 py-4 text-xs">
                  <div>
                    <dt className="text-slate-500">90D Simulated Return</dt>
                    <dd className="mt-1 font-mono-tabular text-base font-semibold text-emerald-400">
                      {lead.return90d}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Max Drawdown</dt>
                    <dd className="mt-1 font-mono-tabular text-base font-semibold text-slate-200">
                      {lead.drawdown}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Risk Tier</dt>
                    <dd className="mt-1 font-mono-tabular text-slate-300">{lead.riskScore}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Demo Followers</dt>
                    <dd className="mt-1 font-mono-tabular text-slate-300">{lead.copiers}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-5 space-y-3">
                {activeAlloc > 0 ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs text-emerald-400">
                      Allocated: ${activeAlloc.toLocaleString()} (Demo)
                    </span>
                    <button
                      type="button"
                      onClick={() => setCopyAllocation(lead.id, 0)}
                      className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                    >
                      Stop Copying
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="100"
                      step="100"
                      aria-label={`Demo allocation for ${lead.handle}`}
                      value={inputs[lead.id] || ''}
                      onChange={(e) => setInputs({ ...inputs, [lead.id]: e.target.value })}
                      className="w-28 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-1.5 font-mono-tabular text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setCopyAllocation(lead.id, Number(inputs[lead.id]) || 1000)}
                      className="flex-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
                    >
                      Copy Strategy (Demo)
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
