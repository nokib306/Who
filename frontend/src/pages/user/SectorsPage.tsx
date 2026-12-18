import { Link } from 'react-router-dom';
import { DemoBanner } from '../../components/DemoBanner';

const SECTORS = [
  { name: 'Semiconductors & Compute', change24h: '+2.64%', change7d: '+6.12%', leaders: ['NVDA', 'AMD', 'TSM'], primarySymbol: 'NVDA' },
  { name: 'Cloud & AI Infrastructure', change24h: '+1.18%', change7d: '+3.45%', leaders: ['MSFT', 'AAPL', 'QQQ'], primarySymbol: 'MSFT' },
  { name: 'Digital Assets', change24h: '+2.41%', change7d: '+7.80%', leaders: ['BTC/USD', 'ETH/USD', 'SOL/USD'], primarySymbol: 'BTC/USD' },
  { name: 'Broad Market Equities', change24h: '+0.64%', change7d: '+1.90%', leaders: ['SPY', 'QQQ'], primarySymbol: 'SPY' },
  { name: 'Clean Energy & Grid', change24h: '-0.45%', change7d: '-1.12%', leaders: ['ICLN'], primarySymbol: 'ICLN' },
  { name: 'Precious Metals & FX', change24h: '+0.35%', change7d: '+0.94%', leaders: ['XAU/USD', 'EUR/USD'], primarySymbol: 'XAU/USD' },
];

export function SectorsPage() {
  return (
    <div className="space-y-6">
      <DemoBanner context="Sector performance figures are simulated demonstration snapshots." />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SECTORS.map((sec) => {
          const isPositive = sec.change24h.startsWith('+');
          return (
            <div key={sec.name} className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold text-slate-100">{sec.name}</h2>
                <span
                  className={`font-mono-tabular text-sm font-semibold ${
                    isPositive ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {sec.change24h}
                </span>
              </div>
              <p className="mt-1 font-mono-tabular text-xs text-slate-400">7D Move: {sec.change7d}</p>

              <div className="mt-4 border-t border-slate-800 pt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400 truncate">
                  Constituents: {sec.leaders.join(' · ')}
                </span>
                <Link
                  to={`/trading?symbol=${encodeURIComponent(sec.primarySymbol)}`}
                  className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
                >
                  Trade Lead
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
