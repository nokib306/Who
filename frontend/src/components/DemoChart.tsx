import { useMemo, useState } from 'react';

interface DemoChartProps {
  symbol: string;
  basePrice: number;
  positive?: boolean;
  height?: number;
}

const TIMEFRAMES = ['1H', '1D', '1W', '1M', '1Y'] as const;

export function DemoChart({ symbol, basePrice, positive = true, height = 240 }: DemoChartProps) {
  const [timeframe, setTimeframe] = useState<(typeof TIMEFRAMES)[number]>('1D');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const seedBase = symbol.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + timeframe.length * 17;
    const count = 36;
    const points: { label: string; value: number }[] = [];
    let current = basePrice * (positive ? 0.94 : 1.04);

    for (let i = 0; i < count; i++) {
      const wave = Math.sin((i + seedBase) * 0.45) * 0.012 + Math.cos((i + seedBase) * 0.21) * 0.008;
      const drift = positive ? 0.0018 : -0.0012;
      current = current * (1 + wave + drift);
      const label =
        timeframe === '1H'
          ? `${String(Math.floor((i * 60) / count)).padStart(2, '0')}m`
          : timeframe === '1D'
            ? `${String(Math.floor((i * 24) / count)).padStart(2, '0')}:00`
            : `D${i + 1}`;
      points.push({ label, value: Number(current.toFixed(2)) });
    }
    points[points.length - 1].value = basePrice;
    return points;
  }, [symbol, basePrice, positive, timeframe]);

  const minVal = Math.min(...series.map((p) => p.value));
  const maxVal = Math.max(...series.map((p) => p.value));
  const range = maxVal - minVal || 1;
  const width = 680;
  const padY = 16;
  const chartH = height - padY * 2;

  const coords = series.map((p, idx) => {
    const x = (idx / (series.length - 1)) * width;
    const y = padY + chartH - ((p.value - minVal) / range) * chartH;
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  const strokeColor = positive ? '#10B981' : '#EF4444';
  const fillId = `grad-${symbol.replace(/[^a-zA-Z0-9]/g, '')}-${timeframe}`;
  const activePoint = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <span className="font-mono-tabular text-2xl font-semibold text-slate-100">
            ${activePoint.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-xs text-slate-400">
            {activePoint.label} · Simulated price feed
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#070B14] p-1">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                timeframe === tf
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-lg border border-slate-800/80 bg-[#070B14] p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full"
          style={{ height }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75].map((ratio) => (
            <line
              key={ratio}
              x1={0}
              y1={height * ratio}
              x2={width}
              y2={height * ratio}
              stroke="#1E293B"
              strokeDasharray="3 4"
              strokeWidth="1"
            />
          ))}

          <path d={areaPath} fill={`url(#${fillId})`} />
          <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" />

          {hoverIdx !== null && (
            <>
              <line
                x1={activePoint.x}
                y1={0}
                x2={activePoint.x}
                y2={height}
                stroke="#334155"
                strokeWidth="1"
              />
              <circle cx={activePoint.x} cy={activePoint.y} r="4.5" fill={strokeColor} stroke="#070B14" strokeWidth="2" />
            </>
          )}

          {coords.map((pt, idx) => (
            <rect
              key={idx}
              x={Math.max(0, pt.x - width / coords.length / 2)}
              y={0}
              width={width / coords.length}
              height={height}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(idx)}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
