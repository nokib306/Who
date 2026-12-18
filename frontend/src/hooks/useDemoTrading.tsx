import React, { createContext, useContext, useState } from 'react';

export interface MarketInstrument {
  symbol: string;
  name: string;
  category: 'Crypto' | 'Stocks' | 'ETFs' | 'Forex' | 'Commodities';
  sector: string;
  price: number;
  change24h: number;
  volume24h: string;
  marketCap: string;
}

export interface DemoHolding {
  symbol: string;
  name: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
}

export interface DemoTransaction {
  id: string;
  date: string;
  type: 'Deposit (Demo)' | 'Withdrawal (Demo)' | 'Buy Order (Demo)' | 'Sell Order (Demo)' | 'Bot Allocation (Demo)';
  asset: string;
  amount: string;
  usdValue: number;
  status: 'Completed' | 'Processing';
}

export const MARKET_INSTRUMENTS: MarketInstrument[] = [
  { symbol: 'BTC/USD', name: 'Bitcoin', category: 'Crypto', sector: 'Digital Assets', price: 94280.5, change24h: 2.84, volume24h: '$38.4B', marketCap: '$1.86T' },
  { symbol: 'ETH/USD', name: 'Ethereum', category: 'Crypto', sector: 'Digital Assets', price: 3425.15, change24h: 1.92, volume24h: '$19.1B', marketCap: '$412B' },
  { symbol: 'SOL/USD', name: 'Solana', category: 'Crypto', sector: 'Digital Assets', price: 214.6, change24h: 4.15, volume24h: '$6.3B', marketCap: '$101B' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', category: 'Stocks', sector: 'Semiconductors', price: 142.8, change24h: 3.12, volume24h: '$29.5B', marketCap: '$3.49T' },
  { symbol: 'AAPL', name: 'Apple Inc.', category: 'Stocks', sector: 'Cloud & AI Infrastructure', price: 234.45, change24h: 0.78, volume24h: '$11.2B', marketCap: '$3.56T' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', category: 'Stocks', sector: 'Cloud & AI Infrastructure', price: 446.2, change24h: 1.15, volume24h: '$9.8B', marketCap: '$3.31T' },
  { symbol: 'SPY', name: 'SPDR S&P 500 ETF', category: 'ETFs', sector: 'Broad Equities', price: 598.4, change24h: 0.64, volume24h: '$24.7B', marketCap: '$618B' },
  { symbol: 'QQQ', name: 'Invesco QQQ Trust', category: 'ETFs', sector: 'Cloud & AI Infrastructure', price: 516.75, change24h: 1.09, volume24h: '$18.2B', marketCap: '$312B' },
  { symbol: 'ICLN', name: 'iShares Global Clean Energy', category: 'ETFs', sector: 'Clean Energy', price: 14.85, change24h: -0.45, volume24h: '$142M', marketCap: '$2.4B' },
  { symbol: 'XAU/USD', name: 'Gold Spot', category: 'Commodities', sector: 'Precious Metals', price: 2668.3, change24h: 0.52, volume24h: '$4.8B', marketCap: 'Spot' },
  { symbol: 'EUR/USD', name: 'Euro / US Dollar', category: 'Forex', sector: 'Global Financials', price: 1.058, change24h: -0.18, volume24h: '$94.0B', marketCap: 'FX' },
];

interface DemoTradingContextValue {
  cashBalance: number;
  holdings: DemoHolding[];
  transactions: DemoTransaction[];
  activeBots: Record<string, boolean>;
  copiedTraders: Record<string, number>;
  placeDemoOrder: (params: { symbol: string; side: 'buy' | 'sell'; quantity: number }) => { ok: boolean; message: string };
  submitDemoTransfer: (params: { kind: 'deposit' | 'withdrawal'; asset: string; amount: number }) => { ok: boolean; message: string };
  toggleBot: (botId: string) => void;
  setCopyAllocation: (traderId: string, amount: number) => void;
}

const DemoTradingContext = createContext<DemoTradingContextValue | null>(null);

export function DemoTradingProvider({ children }: { children: React.ReactNode }) {
  const [cashBalance, setCashBalance] = useState(48500.0);
  const [holdings, setHoldings] = useState<DemoHolding[]>([
    { symbol: 'BTC/USD', name: 'Bitcoin', quantity: 0.35, avgCost: 88200, currentPrice: 94280.5 },
    { symbol: 'NVDA', name: 'NVIDIA Corp.', quantity: 95, avgCost: 128.4, currentPrice: 142.8 },
    { symbol: 'SPY', name: 'SPDR S&P 500 ETF', quantity: 28, avgCost: 572.0, currentPrice: 598.4 },
    { symbol: 'ETH/USD', name: 'Ethereum', quantity: 4.5, avgCost: 3180, currentPrice: 3425.15 },
  ]);
  const [transactions, setTransactions] = useState<DemoTransaction[]>([
    {
      id: 'DEMO-TX-9041',
      date: '2026-12-16 14:22 UTC',
      type: 'Deposit (Demo)',
      asset: 'USD',
      amount: '+50,000.00 USD',
      usdValue: 50000,
      status: 'Completed',
    },
    {
      id: 'DEMO-TX-9042',
      date: '2026-12-16 15:05 UTC',
      type: 'Buy Order (Demo)',
      asset: 'BTC/USD',
      amount: '0.3500 BTC',
      usdValue: 30870,
      status: 'Completed',
    },
    {
      id: 'DEMO-TX-9043',
      date: '2026-12-17 09:40 UTC',
      type: 'Buy Order (Demo)',
      asset: 'NVDA',
      amount: '95.00 NVDA',
      usdValue: 12198,
      status: 'Completed',
    },
    {
      id: 'DEMO-TX-9044',
      date: '2026-12-17 11:18 UTC',
      type: 'Bot Allocation (Demo)',
      asset: 'SPY',
      amount: '28.00 SPY',
      usdValue: 16016,
      status: 'Completed',
    },
  ]);

  const [activeBots, setActiveBots] = useState<Record<string, boolean>>({
    'bot-momentum': true,
    'bot-meanrev': false,
    'bot-grid': true,
    'bot-sector': false,
  });

  const [copiedTraders, setCopiedTraders] = useState<Record<string, number>>({
    'lead-lin': 5000,
  });

  const placeDemoOrder = ({ symbol, side, quantity }: { symbol: string; side: 'buy' | 'sell'; quantity: number }) => {
    const inst = MARKET_INSTRUMENTS.find((m) => m.symbol === symbol);
    if (!inst) return { ok: false, message: 'Instrument not found.' };
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return { ok: false, message: 'Enter a valid positive quantity.' };
    }
    const notional = quantity * inst.price;

    if (side === 'buy') {
      if (notional > cashBalance) {
        return { ok: false, message: 'Insufficient simulated USD cash balance for this order.' };
      }
      setCashBalance((prev) => Number((prev - notional).toFixed(2)));
      setHoldings((prev) => {
        const existing = prev.find((h) => h.symbol === symbol);
        if (existing) {
          const totalQty = existing.quantity + quantity;
          const nextAvg = (existing.quantity * existing.avgCost + notional) / totalQty;
          return prev.map((h) =>
            h.symbol === symbol
              ? { ...h, quantity: Number(totalQty.toFixed(6)), avgCost: Number(nextAvg.toFixed(2)), currentPrice: inst.price }
              : h,
          );
        }
        return [
          ...prev,
          { symbol, name: inst.name, quantity, avgCost: inst.price, currentPrice: inst.price },
        ];
      });
    } else {
      const existing = holdings.find((h) => h.symbol === symbol);
      if (!existing || existing.quantity < quantity) {
        return { ok: false, message: `Insufficient simulated ${symbol} holdings to sell.` };
      }
      setCashBalance((prev) => Number((prev + notional).toFixed(2)));
      setHoldings((prev) =>
        prev
          .map((h) => (h.symbol === symbol ? { ...h, quantity: Number((h.quantity - quantity).toFixed(6)) } : h))
          .filter((h) => h.quantity > 0.000001),
      );
    }

    const txId = `DEMO-TX-${Math.floor(1000 + Math.random() * 9000)}`;
    setTransactions((prev) => [
      {
        id: txId,
        date: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
        type: side === 'buy' ? 'Buy Order (Demo)' : 'Sell Order (Demo)',
        asset: symbol,
        amount: `${quantity} ${symbol.split('/')[0]}`,
        usdValue: Number(notional.toFixed(2)),
        status: 'Completed',
      },
      ...prev,
    ]);

    return {
      ok: true,
      message: `Simulated ${side.toUpperCase()} order filled for ${quantity} ${symbol} ($${notional.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}).`,
    };
  };

  const submitDemoTransfer = ({ kind, asset, amount }: { kind: 'deposit' | 'withdrawal'; asset: string; amount: number }) => {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, message: 'Enter a positive transfer amount.' };
    }
    if (kind === 'withdrawal' && amount > cashBalance) {
      return { ok: false, message: 'Withdrawal exceeds simulated available USD balance.' };
    }
    setCashBalance((prev) =>
      Number((kind === 'deposit' ? prev + amount : prev - amount).toFixed(2)),
    );
    const txId = `DEMO-TX-${Math.floor(1000 + Math.random() * 9000)}`;
    setTransactions((prev) => [
      {
        id: txId,
        date: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
        type: kind === 'deposit' ? 'Deposit (Demo)' : 'Withdrawal (Demo)',
        asset,
        amount: `${kind === 'deposit' ? '+' : '-'}${amount.toFixed(2)} ${asset}`,
        usdValue: Number(amount.toFixed(2)),
        status: 'Completed',
      },
      ...prev,
    ]);
    return {
      ok: true,
      message: `Simulated ${kind} of $${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} recorded in demonstration state.`,
    };
  };

  const toggleBot = (botId: string) => {
    setActiveBots((prev) => ({ ...prev, [botId]: !prev[botId] }));
  };

  const setCopyAllocation = (traderId: string, amount: number) => {
    setCopiedTraders((prev) => {
      if (amount <= 0) {
        const copy = { ...prev };
        delete copy[traderId];
        return copy;
      }
      return { ...prev, [traderId]: amount };
    });
  };

  return (
    <DemoTradingContext.Provider
      value={{
        cashBalance,
        holdings,
        transactions,
        activeBots,
        copiedTraders,
        placeDemoOrder,
        submitDemoTransfer,
        toggleBot,
        setCopyAllocation,
      }}
    >
      {children}
    </DemoTradingContext.Provider>
  );
}

export function useDemoTrading() {
  const ctx = useContext(DemoTradingContext);
  if (!ctx) throw new Error('useDemoTrading must be used inside DemoTradingProvider');
  return ctx;
}
