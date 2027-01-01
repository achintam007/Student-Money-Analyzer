import React, { useMemo } from 'react';
import { Wallet, Plus, Edit3, Trash2, ArrowDownLeft } from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { IncomeRecord } from '../types/finance';
import {
  buildTrendBuckets,
  formatDisplayDate,
  formatMoney,
  getLocalDateKey,
  shiftDateKey,
} from '../utils/financeUtils';
import { SpendingTrendChart } from '../components/charts/FinanceCharts';

interface IncomePageProps {
  onAddIncome: () => void;
  onEditIncome: (income: IncomeRecord) => void;
}

export const IncomePage: React.FC<IncomePageProps> = ({
  onAddIncome,
  onEditIncome,
}) => {
  const { incomes, expenses, deleteIncome, settings } = useFinanceStore();

  const totalIncome = useMemo(() => incomes.reduce((a, b) => a + b.amount, 0), [incomes]);
  const totalExpenses = useMemo(() => expenses.reduce((a, b) => a + b.amount, 0), [expenses]);
  const netBalance = totalIncome - totalExpenses;

  const bySource = useMemo(() => {
    const map = new Map<string, number>();
    for (const i of incomes) {
      map.set(i.source, (map.get(i.source) || 0) + i.amount);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [incomes]);

  const sortedIncomes = useMemo(
    () => [...incomes].sort((a, b) => b.date.localeCompare(a.date)),
    [incomes]
  );

  const today = getLocalDateKey();
  const buckets = useMemo(
    () => buildTrendBuckets(expenses, incomes, shiftDateKey(today, -60), today),
    [expenses, incomes, today]
  );

  const cur = settings.currency;

  return (
    <div className="space-y-6">
      {/* Header & KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Income Recorded</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-2">
            {formatMoney(totalIncome, cur)}
          </div>
          <div className="text-xs text-slate-400 mt-1">{incomes.length} income entries</div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Expenses Recorded</span>
            <Wallet className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-2">
            {formatMoney(totalExpenses, cur)}
          </div>
          <div className="text-xs text-slate-400 mt-1">{expenses.length} expenses</div>
        </div>

        <div className="card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-400">Net Surplus / Balance</div>
            <div
              className={`text-2xl font-bold font-mono mt-2 ${
                netBalance >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-500'
              }`}
            >
              {formatMoney(netBalance, cur)}
            </div>
          </div>
          <button onClick={onAddIncome} className="btn-primary shrink-0">
            <Plus className="w-4 h-4" />
            Add Income
          </button>
        </div>
      </div>

      {/* Income vs Expense Analytics + Sources Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 card-surface p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Income vs Expense (Last 60 Days)
            </h3>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Income
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-500 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                Expenses
              </span>
            </div>
          </div>
          <SpendingTrendChart buckets={buckets} currency={cur} mode="bar" showIncome />
        </div>

        <div className="lg:col-span-4 card-surface p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Income Sources</h3>
          {bySource.length === 0 ? (
            <p className="text-xs text-slate-400">No income sources yet.</p>
          ) : (
            <div className="space-y-3">
              {bySource.map(([src, amt]) => {
                const pct = totalIncome > 0 ? Math.round((amt / totalIncome) * 100) : 0;
                return (
                  <div key={src} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200">{src}</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {formatMoney(amt, cur)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Income History Table */}
      <div className="card-surface overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Income History</h3>
        </div>
        {sortedIncomes.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No income entries yet. Click Add Income to record pocket money, scholarships, or jobs.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {sortedIncomes.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">{inc.title}</div>
                      {inc.notes && <div className="text-xs text-slate-400">{inc.notes}</div>}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                        {inc.source}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">{inc.paymentMethod}</td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-500">
                      {formatDisplayDate(inc.date, settings.dateFormat)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      +{formatMoney(inc.amount, cur)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onEditIncome(inc)}
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteIncome(inc.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
