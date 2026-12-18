import { useState } from 'react';
import { DemoBanner } from '../../components/DemoBanner';

const MANAGED_PLANS = [
  {
    id: 'plan-treasury',
    name: 'Capital Preservation Treasury',
    horizon: '90 Days · Flexible',
    illustrativeRange: '3.5% – 5.2% annualized (variable, not guaranteed)',
    minDemo: 1000,
    risk: 'Low',
    allocation: 'Short-duration sovereign debt ETFs & USD money-market equivalents',
  },
  {
    id: 'plan-balanced',
    name: 'Balanced Multi-Asset Core',
    horizon: '180 Days · Quarterly Rebalance',
    illustrativeRange: '6.0% – 9.5% annualized (variable, not guaranteed)',
    minDemo: 2500,
    risk: 'Moderate',
    allocation: '55% Global Equity ETFs · 30% Investment Grade Fixed Income · 15% Gold/Commodities',
  },
  {
    id: 'plan-tech',
    name: 'Global Infrastructure & AI Growth',
    horizon: '365 Days · Growth Horizon',
    illustrativeRange: '8.0% – 15.0% annualized (variable, higher volatility)',
    minDemo: 5000,
    risk: 'Elevated',
    allocation: 'Semiconductors, cloud compute leaders, and clean-grid infrastructure equities',
  },
];

export function InvestmentsPage() {
  const [selectedPlan, setSelectedPlan] = useState(MANAGED_PLANS[0].id);
  const [demoAmount, setDemoAmount] = useState('5000');
  const [allocatedMsg, setAllocatedMsg] = useState('');

  const activePlan = MANAGED_PLANS.find((p) => p.id === selectedPlan) || MANAGED_PLANS[0];

  return (
    <div className="space-y-6">
      <DemoBanner context="Managed Investment Plans are displayed in Demonstration Mode. Illustrative return ranges are variable market projections—capital is at risk and returns are never guaranteed." />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {MANAGED_PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`rounded-xl border p-5 transition-colors ${
              selectedPlan === plan.id
                ? 'border-blue-500/50 bg-[#0F172A]'
                : 'border-slate-800/90 bg-[#0C1322]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-100">{plan.name}</h2>
              <span className="text-xs font-medium text-slate-400">{plan.risk} Risk</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">{plan.horizon}</p>

            <p className="mt-4 font-mono-tabular text-sm font-medium text-blue-300">
              {plan.illustrativeRange}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">{plan.allocation}</p>

            <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
              <span className="font-mono-tabular text-xs text-slate-400">
                Min Demo: ${plan.minDemo.toLocaleString()}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedPlan(plan.id);
                  setAllocatedMsg('');
                }}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                {selectedPlan === plan.id ? 'Selected' : 'Select Plan'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
        <h3 className="text-base font-semibold text-slate-100">
          Simulate Managed Allocation — {activePlan.name}
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Test portfolio sizing in demonstration mode without committing live funds.
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Simulated Allocation (USD)
            </label>
            <input
              type="number"
              min={activePlan.minDemo}
              value={demoAmount}
              onChange={(e) => setDemoAmount(e.target.value)}
              className="w-48 rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 font-mono-tabular text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              setAllocatedMsg(
                `Simulated allocation of $${(Number(demoAmount) || 0).toLocaleString()} modeled under ${activePlan.name} (Demonstration Mode).`,
              )
            }
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
          >
            Simulate Allocation
          </button>
        </div>
        {allocatedMsg && (
          <p className="mt-3 text-xs text-emerald-400">{allocatedMsg}</p>
        )}
      </section>
    </div>
  );
}
