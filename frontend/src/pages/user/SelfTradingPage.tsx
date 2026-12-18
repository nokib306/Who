import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DemoBanner } from '../../components/DemoBanner';
import { DemoChart } from '../../components/DemoChart';
import { MARKET_INSTRUMENTS, useDemoTrading } from '../../hooks/useDemoTrading';

export function SelfTradingPage() {
  const [searchParams] = useSearchParams();
  const initialSymbol = searchParams.get('symbol') || 'BTC/USD';
  const [selectedSymbol, setSelectedSymbol] = useState(
    MARKET_INSTRUMENTS.some((m) => m.symbol === initialSymbol) ? initialSymbol : 'BTC/USD',
  );
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [orderType, setOrderType] = useState<'Market' | 'Limit'>('Market');
  const [quantity, setQuantity] = useState('0.05');
  const [limitPrice, setLimitPrice] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const { cashBalance, holdings, placeDemoOrder } = useDemoTrading();

  const instrument = useMemo(
    () => MARKET_INSTRUMENTS.find((m) => m.symbol === selectedSymbol) || MARKET_INSTRUMENTS[0],
    [selectedSymbol],
  );

  const currentHolding = holdings.find((h) => h.symbol === instrument.symbol);

  const orderBook = useMemo(() => {
    const p = instrument.price;
    const step = p * 0.0008;
    return {
      asks: [3, 2, 1].map((i) => ({
        price: (p + step * i).toFixed(2),
        size: (0.42 * i).toFixed(3),
      })),
      bids: [1, 2, 3].map((i) => ({
        price: (p - step * i).toFixed(2),
        size: (0.51 * i).toFixed(3),
      })),
    };
  }, [instrument.price]);

  const estimatedNotional = (Number(quantity) || 0) * (orderType === 'Limit' && Number(limitPrice) > 0 ? Number(limitPrice) : instrument.price);

  const handleOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const res = placeDemoOrder({
      symbol: instrument.symbol,
      side,
      quantity: Number(quantity),
    });
    setFeedback(res);
  };

  return (
    <div className="space-y-6">
      <DemoBanner context="Self Trading executes simulated orders against in-memory demonstration balances and pricing. Live market execution and real brokerage custody are not connected." />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Market Selector + Chart */}
        <div className="xl:col-span-8 space-y-5">
          <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <select
                  aria-label="Select trading instrument"
                  value={instrument.symbol}
                  onChange={(e) => {
                    setSelectedSymbol(e.target.value);
                    setFeedback(null);
                  }}
                  className="rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm font-semibold text-slate-100 focus:border-blue-500 focus:outline-none"
                >
                  {MARKET_INSTRUMENTS.map((m) => (
                    <option key={m.symbol} value={m.symbol}>
                      {m.symbol} — {m.name}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-slate-400">
                  {instrument.category} · {instrument.sector}
                </span>
              </div>

              <div className="flex items-center gap-5 text-xs">
                <div>
                  <span className="text-slate-500 block">24h Change</span>
                  <span
                    className={`font-mono-tabular font-medium ${
                      instrument.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {instrument.change24h >= 0 ? '+' : ''}
                    {instrument.change24h.toFixed(2)}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">24h Volume</span>
                  <span className="font-mono-tabular text-slate-200">{instrument.volume24h}</span>
                </div>
              </div>
            </div>

            <DemoChart
              symbol={instrument.symbol}
              basePrice={instrument.price}
              positive={instrument.change24h >= 0}
              height={280}
            />
          </div>

          {/* Open Simulated Holdings */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
            <h2 className="mb-3 text-base font-semibold text-slate-100">Open Simulated Positions</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="pb-2.5 font-medium">Symbol</th>
                    <th className="pb-2.5 font-medium text-right">Quantity</th>
                    <th className="pb-2.5 font-medium text-right">Avg Entry</th>
                    <th className="pb-2.5 font-medium text-right">Mark Price</th>
                    <th className="pb-2.5 font-medium text-right">Unrealized P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {holdings.map((h) => {
                    const pnl = (h.currentPrice - h.avgCost) * h.quantity;
                    return (
                      <tr key={h.symbol}>
                        <td className="py-2.5 font-medium text-slate-100">{h.symbol}</td>
                        <td className="py-2.5 text-right font-mono-tabular text-slate-300">{h.quantity}</td>
                        <td className="py-2.5 text-right font-mono-tabular text-slate-300">${h.avgCost.toFixed(2)}</td>
                        <td className="py-2.5 text-right font-mono-tabular text-slate-100">${h.currentPrice.toFixed(2)}</td>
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
        </div>

        {/* Order Ticket + Depth */}
        <div className="xl:col-span-4 space-y-5">
          <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
            <h2 className="mb-4 text-base font-semibold text-slate-100">Order Ticket (Demo)</h2>

            <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-lg border border-slate-800 bg-[#070B14] p-1">
              <button
                type="button"
                onClick={() => setSide('buy')}
                className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                  side === 'buy' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Buy {instrument.symbol.split('/')[0]}
              </button>
              <button
                type="button"
                onClick={() => setSide('sell')}
                className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                  side === 'sell' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sell {instrument.symbol.split('/')[0]}
              </button>
            </div>

            <div className="mb-4 flex items-center gap-2">
              {(['Market', 'Limit'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setOrderType(t)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium border transition-colors ${
                    orderType === t
                      ? 'border-blue-500/40 bg-blue-600/15 text-blue-300'
                      : 'border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t} Order
                </button>
              ))}
            </div>

            <form onSubmit={handleOrder} className="space-y-4">
              {orderType === 'Limit' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Limit Price (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={limitPrice}
                    onChange={(e) => setLimitPrice(e.target.value)}
                    placeholder={instrument.price.toFixed(2)}
                    className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 font-mono-tabular text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Quantity ({instrument.symbol.split('/')[0]})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.0001"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 font-mono-tabular text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5 rounded-lg border border-slate-800 bg-[#070B14] p-3 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Available Demo Cash</span>
                  <span className="font-mono-tabular text-slate-200">
                    ${cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Held {instrument.symbol.split('/')[0]}</span>
                  <span className="font-mono-tabular text-slate-200">
                    {currentHolding ? currentHolding.quantity : 0}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-1.5 font-medium text-slate-200">
                  <span>Estimated Value</span>
                  <span className="font-mono-tabular">
                    ${estimatedNotional.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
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
                className={`w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors ${
                  side === 'buy' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                Place Simulated {side === 'buy' ? 'Buy' : 'Sell'} Order
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-100">Simulated Order Book</h3>
            <div className="space-y-1 font-mono-tabular text-xs">
              {orderBook.asks.map((a, idx) => (
                <div key={`ask-${idx}`} className="flex justify-between text-rose-400">
                  <span>${a.price}</span>
                  <span className="text-slate-400">{a.size}</span>
                </div>
              ))}
              <div className="my-2 border-y border-slate-800 py-1.5 text-center text-slate-200 font-semibold">
                Mark ${instrument.price.toFixed(2)}
              </div>
              {orderBook.bids.map((b, idx) => (
                <div key={`bid-${idx}`} className="flex justify-between text-emerald-400">
                  <span>${b.price}</span>
                  <span className="text-slate-400">{b.size}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
