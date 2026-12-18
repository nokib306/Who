import { Link } from 'react-router-dom';
import { ArrowUpRight, ShieldCheck, Wallet, CandlestickChart, Bot } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { MARKET_INSTRUMENTS, useDemoTrading } from '../../hooks/useDemoTrading';
import { DemoBanner } from '../../components/DemoBanner';
import { DemoChart } from '../../components/DemoChart';
import { StatusIndicator } from '../../components/StatusBadge';

export function DashboardPage() {
  const { user } = useAuth();
  const { cashBalance, holdings, transactions, activeBots } = useDemoTrading();

  const holdingsValue = holdings.reduce((sum, h) => sum + h.quantity * h.currentPrice, 0);
  const costBasis = holdings.reduce((sum, h) => sum + h.quantity * h.avgCost, 0);
  const totalEquity = cashBalance + holdingsValue;
  const unrealizedPnl = holdingsValue - costBasis;
  const unrealizedPct = costBasis > 0 ? (unrealizedPnl / costBasis) * 100 : 0;
  const activeBotCount = Object.values(activeBots).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <DemoBanner />

      {/* Account & Status Summary Bar */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">
              Welcome back, <span className="text-slate-200 font-medium">{user?.firstName} {user?.lastName}</span>
              {' · '}
              <span>@{user?.username}</span>
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <span className="font-mono-tabular text-sm font-medium text-slate-100">
                User ID: {user?.userCode}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <StatusIndicator label={user?.accountStatus || 'Active'} />
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-xs text-slate-400">
                KYC: <span className="text-slate-200">{user?.kycStatus}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/trading"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-500 transition-colors"
            >
              <CandlestickChart className="h-3.5 w-3.5" />
              <span>Trade Terminal</span>
            </Link>
            <Link
              to="/wallet"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>Demo Wallet</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <span className="text-xs text-slate-400">Simulated Total Equity</span>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-100">
            ${totalEquity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="mt-1 text-xs text-slate-500">Demo cash + simulated positions</p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <span className="text-xs text-slate-400">Simulated Buying Power</span>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-100">
            ${cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="mt-1 text-xs text-slate-500">Available demo USD balance</p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <span className="text-xs text-slate-400">Unrealized Demo P&amp;L</span>
          <p
            className={`mt-2 font-mono-tabular text-2xl font-semibold ${
              unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {unrealizedPnl >= 0 ? '+' : '-'}$
            {Math.abs(unrealizedPnl).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="mt-1 font-mono-tabular text-xs text-slate-400">
            {unrealizedPct >= 0 ? '+' : ''}
            {unrealizedPct.toFixed(2)}% vs. demo cost basis
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <span className="text-xs text-slate-400">Automation &amp; Verification</span>
          <div className="mt-2 flex items-center justify-between">
            <span className="font-mono-tabular text-2xl font-semibold text-slate-100">
              {activeBotCount} Active
            </span>
            <Bot className="h-5 w-5 text-blue-400" />
          </div>
          <Link to="/kyc" className="mt-1 inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>KYC: {user?.kycStatus}</span>
          </Link>
        </div>
      </section>

      {/* Main Chart + Watchlist */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-100">Portfolio &amp; Benchmark Curve</h2>
              <p className="text-xs text-slate-400">BTC/USD reference index · Interactive demonstration curve</p>
            </div>
            <Link
              to="/trading"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              <span>Open Terminal</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <DemoChart symbol="BTC/USD" basePrice={94280.5} positive height={250} />
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">Market Watchlist</h2>
            <Link to="/instruments" className="text-xs font-medium text-blue-400 hover:text-blue-300">
              All Instruments
            </Link>
          </div>
          <div className="divide-y divide-slate-800/80">
            {MARKET_INSTRUMENTS.slice(0, 6).map((item) => (
              <Link
                key={item.symbol}
                to={`/trading?symbol=${encodeURIComponent(item.symbol)}`}
                className="flex items-center justify-between py-2.5 hover:bg-slate-800/30 px-2 -mx-2 rounded-md transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-slate-100">{item.symbol}</p>
                  <p className="text-xs text-slate-500">{item.name}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono-tabular text-sm font-medium text-slate-100">
                    ${item.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <p
                    className={`font-mono-tabular text-xs ${
                      item.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {item.change24h >= 0 ? '+' : ''}
                    {item.change24h.toFixed(2)}%
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Holdings & Recent Activity */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">Simulated Positions</h2>
            <Link to="/wallet" className="text-xs font-medium text-blue-400 hover:text-blue-300">
              Manage Wallet
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="pb-2.5 font-medium">Asset</th>
                  <th className="pb-2.5 font-medium text-right">Qty</th>
                  <th className="pb-2.5 font-medium text-right">Value</th>
                  <th className="pb-2.5 font-medium text-right">P&amp;L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {holdings.map((h) => {
                  const val = h.quantity * h.currentPrice;
                  const pnl = (h.currentPrice - h.avgCost) * h.quantity;
                  return (
                    <tr key={h.symbol}>
                      <td className="py-2.5">
                        <span className="font-medium text-slate-100">{h.symbol}</span>
                        <span className="block text-xs text-slate-500">{h.name}</span>
                      </td>
                      <td className="py-2.5 text-right font-mono-tabular text-slate-300">
                        {h.quantity}
                      </td>
                      <td className="py-2.5 text-right font-mono-tabular text-slate-100">
                        ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td
                        className={`py-2.5 text-right font-mono-tabular ${
                          pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {pnl >= 0 ? '+' : '-'}${Math.abs(pnl).toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">Recent Simulated Activity</h2>
            <Link to="/transactions" className="text-xs font-medium text-blue-400 hover:text-blue-300">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="pb-2.5 font-medium">Type</th>
                  <th className="pb-2.5 font-medium">Asset</th>
                  <th className="pb-2.5 font-medium text-right">Amount</th>
                  <th className="pb-2.5 font-medium text-right">USD Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {transactions.slice(0, 5).map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5">
                      <span className="text-slate-200">{tx.type}</span>
                      <span className="block font-mono-tabular text-[11px] text-slate-500">{tx.date}</span>
                    </td>
                    <td className="py-2.5 text-slate-300">{tx.asset}</td>
                    <td className="py-2.5 text-right font-mono-tabular text-slate-300">{tx.amount}</td>
                    <td className="py-2.5 text-right font-mono-tabular text-slate-100">
                      ${tx.usdValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
