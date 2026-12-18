import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { useDemoTrading } from '../../hooks/useDemoTrading';

export function WalletPage() {
  const { cashBalance, holdings, submitDemoTransfer } = useDemoTrading();
  const [tab, setTab] = useState<'deposit' | 'withdrawal'>('deposit');
  const [amount, setAmount] = useState('2500');
  const [method, setMethod] = useState('Simulated Wire Transfer');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const holdingsValue = holdings.reduce((sum, h) => sum + h.quantity * h.currentPrice, 0);

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitDemoTransfer({
      kind: tab,
      asset: 'USD',
      amount: Number(amount),
    });
    setFeedback(res);
  };

  return (
    <div className="space-y-6">
      <DemoBanner context="Wallet balances, deposits, and withdrawals operate strictly in Demonstration Mode. No real bank rails, custody, or fiat settlement are active." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <span className="text-xs text-slate-400">Simulated Cash (USD)</span>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-100">
            ${cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <span className="text-xs text-slate-400">Simulated Holdings Value</span>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-100">
            ${holdingsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <span className="text-xs text-slate-400">Total Demo Wallet Equity</span>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-emerald-400">
            ${(cashBalance + holdingsValue).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Deposits & Withdrawals Simulator */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <h2 className="text-base font-semibold text-slate-100">Deposits &amp; Withdrawals (Demo)</h2>
          <p className="mt-1 text-xs text-slate-400">
            Simulate funding or withdrawing demo USD liquidity.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-[#070B14] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('deposit');
                setFeedback(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors ${
                tab === 'deposit' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowDownLeft className="h-3.5 w-3.5" />
              <span>Deposit (Demo)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('withdrawal');
                setFeedback(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors ${
                tab === 'withdrawal' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Withdraw (Demo)</span>
            </button>
          </div>

          <form onSubmit={handleTransfer} className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Funding Rail</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              >
                <option>Simulated Wire Transfer</option>
                <option>Simulated ACH / SEPA</option>
                <option>Simulated USDC Settlement</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Amount (USD)</label>
              <input
                type="number"
                min="10"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 font-mono-tabular text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {feedback && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs ${
                  feedback.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}
              >
                {feedback.message}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500"
            >
              {tab === 'deposit' ? 'Simulate Demo Deposit' : 'Simulate Demo Withdrawal'}
            </button>
          </form>
        </div>

        {/* Asset Custody Breakdown */}
        <div className="lg:col-span-7 rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <h2 className="mb-4 text-base font-semibold text-slate-100">Demonstration Asset Balances</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="pb-2.5 font-medium">Asset</th>
                  <th className="pb-2.5 font-medium text-right">Quantity</th>
                  <th className="pb-2.5 font-medium text-right">Mark Price</th>
                  <th className="pb-2.5 font-medium text-right">Demo Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                <tr>
                  <td className="py-3">
                    <span className="font-medium text-slate-100">USD</span>
                    <span className="block text-xs text-slate-500">Demo Cash Reserve</span>
                  </td>
                  <td className="py-3 text-right font-mono-tabular text-slate-200">
                    {cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 text-right font-mono-tabular text-slate-400">$1.00</td>
                  <td className="py-3 text-right font-mono-tabular text-slate-100">
                    ${cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                {holdings.map((h) => (
                  <tr key={h.symbol}>
                    <td className="py-3">
                      <span className="font-medium text-slate-100">{h.symbol}</span>
                      <span className="block text-xs text-slate-500">{h.name}</span>
                    </td>
                    <td className="py-3 text-right font-mono-tabular text-slate-200">{h.quantity}</td>
                    <td className="py-3 text-right font-mono-tabular text-slate-300">
                      ${h.currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right font-mono-tabular text-slate-100">
                      ${(h.quantity * h.currentPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
