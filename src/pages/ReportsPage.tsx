import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Download, Printer } from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { TimeFilterPreset } from '../types/finance';
import {
  buildTrendBuckets,
  computeCategoryStats,
  evaluateBudgetAlerts,
  exportRowsToCsv,
  formatDisplayDate,
  formatMoney,
  getLocalDateKey,
  resolveDateRange,
  shiftDateKey,
} from '../utils/financeUtils';
import { TimeFilterBar } from '../components/common/TimeFilterBar';
import { CategoryComparisonBars, SpendingTrendChart } from '../components/charts/FinanceCharts';

const REPORT_PRESETS: TimeFilterPreset[] = [
  'today',
  'this_week',
  'this_month',
  'this_year',
  'custom',
];

const REPORT_LABELS: Partial<Record<TimeFilterPreset, string>> = {
  today: 'Daily Report',
  this_week: 'Weekly Report',
  this_month: 'Monthly Report',
  this_year: 'Yearly Report',
  custom: 'Custom Period',
};

export const ReportsPage: React.FC = () => {
  const { expenses, incomes, categories, budgets, goals, settings } = useFinanceStore();

  const today = getLocalDateKey();
  const [preset, setPreset] = useState<TimeFilterPreset>('this_month');
  const [customStart, setCustomStart] = useState(shiftDateKey(today, -29));
  const [customEnd, setCustomEnd] = useState(today);

  const range = useMemo(
    () => resolveDateRange(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  const filteredExpenses = useMemo(
    () => expenses.filter((e) => e.date >= range.start && e.date <= range.end),
    [expenses, range]
  );
  const filteredIncomes = useMemo(
    () => incomes.filter((i) => i.date >= range.start && i.date <= range.end),
    [incomes, range]
  );

  const totalIncome = useMemo(
    () => filteredIncomes.reduce((a, b) => a + b.amount, 0),
    [filteredIncomes]
  );
  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((a, b) => a + b.amount, 0),
    [filteredExpenses]
  );
  const netBalance = totalIncome - totalExpenses;

  const catStats = useMemo(
    () => computeCategoryStats(filteredExpenses, [], categories).filter((c) => c.total > 0),
    [filteredExpenses, categories]
  );

  const trendBuckets = useMemo(
    () => buildTrendBuckets(filteredExpenses, filteredIncomes, range.start, range.end),
    [filteredExpenses, filteredIncomes, range]
  );

  const budgetAlerts = useMemo(
    () => evaluateBudgetAlerts(expenses, budgets, categories, settings),
    [expenses, budgets, categories, settings]
  );

  const handleExportReportCsv = () => {
    exportRowsToCsv(
      `financial-report-${range.start}-to-${range.end}.csv`,
      ['Section', 'Item', 'Category / Scope', 'Date', 'Amount', 'Details'],
      [
        ['Summary', 'Total Income', 'Period', `${range.start} to ${range.end}`, totalIncome, `${filteredIncomes.length} entries`],
        ['Summary', 'Total Expenses', 'Period', `${range.start} to ${range.end}`, totalExpenses, `${filteredExpenses.length} entries`],
        ['Summary', 'Net Balance', 'Period', `${range.start} to ${range.end}`, netBalance, ''],
        ...catStats.map((c) => [
          'Category Breakdown',
          c.category.name,
          `${c.percent}% share`,
          `${range.start} to ${range.end}`,
          c.total,
          `${c.count} transactions`,
        ]),
        ...goals.map((g) => [
          'Savings Goal',
          g.name,
          `Target: ${g.targetAmount}`,
          g.targetDate,
          g.savedAmount,
          `${Math.round((g.savedAmount / Math.max(1, g.targetAmount)) * 100)}% funded`,
        ]),
      ]
    );
  };

  const cur = settings.currency;

  return (
    <div className="space-y-6">
      {/* Report Controls */}
      <div className="card-surface p-5 space-y-4 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            Reports
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handleExportReportCsv} className="btn-secondary py-1.5 px-3 text-xs">
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button onClick={() => window.print()} className="btn-primary py-1.5 px-3 text-xs">
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
          </div>
        </div>

        <TimeFilterBar
          presets={REPORT_PRESETS}
          preset={preset}
          onPresetChange={setPreset}
          customStart={customStart}
          customEnd={customEnd}
          onCustomStartChange={setCustomStart}
          onCustomEndChange={setCustomEnd}
          labelOverrides={REPORT_LABELS}
        />
      </div>

      {/* Printable Report Sheet */}
      <div className="space-y-5">
        <div className="card-surface p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {REPORT_LABELS[preset] || 'Financial Report'} — {settings.profileName}
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Period: {formatDisplayDate(range.start, settings.dateFormat)} to{' '}
                {formatDisplayDate(range.end, settings.dateFormat)} · Currency: {cur}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
            <div className="p-4 rounded-xl bg-emerald-500/8 border border-emerald-500/20">
              <div className="text-xs text-slate-500">Total Income</div>
              <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                {formatMoney(totalIncome, cur)}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-rose-500/8 border border-rose-500/20">
              <div className="text-xs text-slate-500">Total Expenses</div>
              <div className="text-xl font-bold font-mono text-rose-500 mt-1">
                {formatMoney(totalExpenses, cur)}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800/70">
              <div className="text-xs text-slate-500">Net Balance</div>
              <div
                className={`text-xl font-bold font-mono mt-1 ${
                  netBalance >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-500'
                }`}
              >
                {formatMoney(netBalance, cur)}
              </div>
            </div>
          </div>
        </div>

        {/* Category Breakdown & Trends */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 card-surface p-5 space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Category Breakdown
            </h4>
            <CategoryComparisonBars stats={catStats} currency={cur} />
          </div>

          <div className="lg:col-span-7 card-surface p-5 space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Spending & Income Trend
            </h4>
            <SpendingTrendChart buckets={trendBuckets} currency={cur} mode="bar" showIncome />
          </div>
        </div>

        {/* Budget Performance & Savings Progress */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card-surface p-5 space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Budget Performance
            </h4>
            {budgetAlerts.length === 0 ? (
              <p className="text-xs text-slate-400">No active budgets configured.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {budgetAlerts.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0"
                  >
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {b.label} <span className="text-slate-400">({b.scope})</span>
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {formatMoney(b.spent, cur)} / {formatMoney(b.budget, cur)} ({b.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface p-5 space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Savings Goals Progress
            </h4>
            {goals.length === 0 ? (
              <p className="text-xs text-slate-400">No savings goals created.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {goals.map((g) => {
                  const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100)) : 0;
                  return (
                    <div
                      key={g.id}
                      className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-200">{g.name}</span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatMoney(g.savedAmount, cur)} / {formatMoney(g.targetAmount, cur)} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
