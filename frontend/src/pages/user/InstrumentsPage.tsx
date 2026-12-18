import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { MARKET_INSTRUMENTS } from '../../hooks/useDemoTrading';

const CATEGORIES = ['All', 'Stocks', 'ETFs', 'Crypto', 'Commodities', 'Forex'] as const;

export function InstrumentsPage() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return MARKET_INSTRUMENTS.filter((item) => {
      const catOk = category === 'All' || item.category === category;
      const q = query.trim().toLowerCase();
      const qOk =
        !q ||
        item.symbol.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.sector.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [category, query]);

  return (
    <div className="space-y-6">
      <DemoBanner context="Stocks, ETFs, Crypto, and FX prices shown below are simulated reference quotes." />

      <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#070B14] p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search symbol or name..."
              className="w-full rounded-lg border border-slate-700 bg-[#070B14] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="pb-3 font-medium">Instrument</th>
                <th className="pb-3 font-medium">Class</th>
                <th className="pb-3 font-medium">Sector</th>
                <th className="pb-3 font-medium text-right">Simulated Price</th>
                <th className="pb-3 font-medium text-right">24h Change</th>
                <th className="pb-3 font-medium text-right">24h Volume</th>
                <th className="pb-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((item) => (
                <tr key={item.symbol} className="hover:bg-slate-800/25">
                  <td className="py-3">
                    <span className="font-medium text-slate-100">{item.symbol}</span>
                    <span className="block text-xs text-slate-500">{item.name}</span>
                  </td>
                  <td className="py-3 text-xs text-slate-300">{item.category}</td>
                  <td className="py-3 text-xs text-slate-400">{item.sector}</td>
                  <td className="py-3 text-right font-mono-tabular text-slate-100">
                    ${item.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}
                  </td>
                  <td
                    className={`py-3 text-right font-mono-tabular ${
                      item.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {item.change24h >= 0 ? '+' : ''}
                    {item.change24h.toFixed(2)}%
                  </td>
                  <td className="py-3 text-right font-mono-tabular text-xs text-slate-300">
                    {item.volume24h}
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      to={`/trading?symbol=${encodeURIComponent(item.symbol)}`}
                      className="inline-flex rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-blue-400 hover:bg-slate-800"
                    >
                      Trade
                    </Link>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-400">
                    No matching instruments found.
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
