import { Bot, Play, Pause } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { StatusIndicator } from '../../components/StatusBadge';
import { useDemoTrading } from '../../hooks/useDemoTrading';

const STRATEGY_BOTS = [
  {
    id: 'bot-momentum',
    name: 'Trend Momentum Core',
    pair: 'BTC/USD · ETH/USD',
    cadence: '4H Breakout Signals',
    backtestRange: '+8.4% to +14.2% (Simulated 90d Backtest)',
    maxDrawdown: '6.8%',
    risk: 'Moderate',
    allocationUsd: 12000,
    description: 'Tracks multi-session moving average crossovers with volatility-adjusted stop bands.',
  },
  {
    id: 'bot-meanrev',
    name: 'Equities Mean Reversion',
    pair: 'SPY · QQQ · NVDA',
    cadence: '1H Statistical Spread',
    backtestRange: '+4.1% to +7.6% (Simulated 90d Backtest)',
    maxDrawdown: '4.2%',
    risk: 'Conservative',
    allocationUsd: 8500,
    description: 'Monitors short-term z-score deviations across large-cap technology and index ETFs.',
  },
  {
    id: 'bot-grid',
    name: 'Range Volatility Grid',
    pair: 'ETH/USD · SOL/USD',
    cadence: '15M Grid Rebalancing',
    backtestRange: '+6.0% to +11.5% (Simulated 90d Backtest)',
    maxDrawdown: '8.4%',
    risk: 'Moderate-High',
    allocationUsd: 6000,
    description: 'Places staggered limit bands inside bounded consolidation ranges.',
  },
  {
    id: 'bot-sector',
    name: 'Macro Sector Rotator',
    pair: 'SPY · ICLN · XAU/USD',
    cadence: 'Weekly Momentum Weighting',
    backtestRange: '+3.2% to +6.9% (Simulated 90d Backtest)',
    maxDrawdown: '3.9%',
    risk: 'Conservative',
    allocationUsd: 10000,
    description: 'Rebalances simulated exposure across equities, clean energy, and defensive metals.',
  },
];

export function TradingBotsPage() {
  const { activeBots, toggleBot } = useDemoTrading();

  return (
    <div className="space-y-6">
      <DemoBanner context="AI Trading Bots operate in Demonstration Mode using illustrative historical backtest ranges. Past simulated performance does not guarantee future results." />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {STRATEGY_BOTS.map((bot) => {
          const isRunning = Boolean(activeBots[bot.id]);
          return (
            <div
              key={bot.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0C1322] p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-blue-500/25 bg-blue-500/10 text-blue-400">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-slate-100">{bot.name}</h2>
                      <p className="text-xs text-slate-400">{bot.pair} · {bot.cadence}</p>
                    </div>
                  </div>
                  <StatusIndicator label={isRunning ? 'Active' : 'Inactive'} />
                </div>

                <p className="mt-4 text-sm text-slate-300 leading-relaxed">{bot.description}</p>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800 pt-4 text-xs">
                  <div>
                    <dt className="text-slate-500">Historical Simulation</dt>
                    <dd className="mt-0.5 font-mono-tabular text-slate-200">{bot.backtestRange}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Simulated Max Drawdown</dt>
                    <dd className="mt-0.5 font-mono-tabular text-slate-200">{bot.maxDrawdown} · {bot.risk}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                <span className="font-mono-tabular text-xs text-slate-400">
                  Demo Allocation: ${bot.allocationUsd.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => toggleBot(bot.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    isRunning
                      ? 'border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                      : 'bg-blue-600 text-white hover:bg-blue-500'
                  }`}
                >
                  {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isRunning ? 'Pause Demo Bot' : 'Activate Demo Bot'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
