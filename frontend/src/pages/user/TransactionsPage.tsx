import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { StatusIndicator } from '../../components/StatusBadge';
import { useDemoTrading } from '../../hooks/useDemoTrading';

export function TransactionsPage() {
  const { transactions } = useDemoTrading();
  const [filterType, setFilterType] = useState('All');
  const [query, setQuery] = useState('');

  const types = ['All', 'Deposit (Demo)', 'Withdrawal (Demo)', 'Buy Order (Demo)', 'Sell Order (Demo)', 'Bot Allocation (Demo)'];

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      const typeOk = filterType === 'All' || tx.type === filterType;
      const q = query.trim().toLowerCase();
      const qOk =
        !q ||
        tx.id.toLowerCase().includes(q) ||
        tx.asset.toLowerCase().includes(q) ||
        tx.type.toLowerCase().includes(q);
      return typeOk && qOk;
    });
  }, [transactions, filterType, query]);

  const exportCsv = () => {
    const header = 'ID,Date,Type,Asset,Amount,USD Value,Status\n';
    const rows = filtered
      .map((t) => `"${t.id}","${t.date}","${t.type}","${t.asset}","${t.amount}",${t.usdValue},"${t.status}"`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fortora-demo-transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <DemoBanner context="Transaction entries shown below are simulated demonstration events for the current session and are not verified financial ledger records." />

      <div className="rounded-xl border border-slate-800/90 bg-[#0C1322] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter transaction type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
            >
              {types.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <div className="relative w-56">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ID or asset..."
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] py-2 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="pb-3 font-medium">Reference ID</th>
                <th className="pb-3 font-medium">Timestamp</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Asset</th>
                <th className="pb-3 font-medium text-right">Amount</th>
                <th className="pb-3 font-medium text-right">USD Equivalent</th>
                <th className="pb-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-3 font-mono-tabular text-xs text-slate-300">{tx.id}</td>
                  <td className="py-3 font-mono-tabular text-xs text-slate-400">{tx.date}</td>
                  <td className="py-3 text-xs text-slate-200">{tx.type}</td>
                  <td className="py-3 text-xs text-slate-300">{tx.asset}</td>
                  <td className="py-3 text-right font-mono-tabular text-xs text-slate-200">{tx.amount}</td>
                  <td className="py-3 text-right font-mono-tabular text-xs text-slate-100">
                    ${tx.usdValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 text-right">
                    <StatusIndicator label={tx.status} />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-400">
                    No demonstration transactions match your filter.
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
