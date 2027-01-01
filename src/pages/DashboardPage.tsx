import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  PiggyBank,
  Plus,
  AlertTriangle,
} from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { TimeFilterPreset } from '../types/finance';
import {
  buildTrendBuckets,
  computeCategoryStats,
  daysBetweenInclusive,
  evaluateBudgetAlerts,
  formatDisplayDate,
  formatMoney,
  getLocalDateKey,
  resolveDateRange,
  shiftDateKey,
} from '../utils/financeUtils';
import { TimeFilterBar } from '../components/common/TimeFilterBar';
import { InteractivePieDonutChart, SpendingTrendChart } from '../components/charts/FinanceCharts';
import { CategoryIcon } from '../components/icons/CategoryIcon';

interface DashboardPageProps {
  onAddExpense: () => void;
  onAddIncome: () => void;
}

const DASHBOARD_PRESETS: TimeFilterPreset[] = [
  'today',
  'this_week',
  'this_month',
  'this_year',
  'custom',
];

const DASHBOARD_LABELS: Partial<Record<TimeFilterPreset, string>> = {
  today: 'Daily',
  this_week: 'Weekly',
  this_month: 'Monthly',
  this_year: 'Yearly',
  custom: 'Custom',
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onAddExpense,
  onAddIncome,
}) => {
  const { expenses, incomes, categories, budgets, goals, settings, setActiveSection } =
    useFinanceStore();

  const todayKey = getLocalDateKey();
  const [preset, setPreset] = useState<TimeFilterPreset>('this_month');
  const [customStart, setCustomStart] = useState(shiftDateKey(todayKey, -29));
  const [customEnd, setCustomEnd] = useState(todayKey);
  const [graphMode, setGraphMode] = useState<'bar' | 'line'>('bar');

  const range = useMemo(
    () => resolveDateRange(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  const filteredExpenses = useMemo(
    () => expenses.filter((e) => e.date >= range.start && e.date <= range.end),
    [expenses, range]
  );
  const prevExpenses = useMemo(
    () => expenses.filter((e) => e.date >= range.prevStart && e.date <= range.prevEnd),
    [expenses, range]
  );
  const filteredIncomes = useMemo(
    () => incomes.filter((i) => i.date >= range.start && i.date <= range.end),
    [incomes, range]
  );

  const totalSpent = useMemo(
    () => filteredExpenses.reduce((acc, e) => acc + e.amount, 0),
    [filteredExpenses]
  );
  const totalReceived = useMemo(
    () => filteredIncomes.reduce((acc, i) => acc + i.amount, 0),
    [filteredIncomes]
  );

  const allTimeSpent = useMemo(() => expenses.reduce((a, b) => a + b.amount, 0), [expenses]);
  const allTimeReceived = useMemo(() => incomes.reduce((a, b) => a + b.amount, 0), [incomes]);
  const currentAvailableBalance = allTimeReceived - allTimeSpent;

  const totalGoalSavings = useMemo(
    () => goals.reduce((acc, g) => acc + g.savedAmount, 0),
    [goals]
  );

  const spanDays = daysBetweenInclusive(range.start, range.end);
  const avgDaily = totalSpent / spanDays;
  const avgWeekly = (totalSpent / spanDays) * 7;
  const avgMonthly = (totalSpent / spanDays) * 30;

  const catStats = useMemo(
    () => computeCategoryStats(filteredExpenses, prevExpenses, categories),
    [filteredExpenses, prevExpenses, categories]
  );
  const highestCategory = catStats.find((c) => c.total > 0) || null;

  const trendBuckets = useMemo(
    () => buildTrendBuckets(filteredExpenses, filteredIncomes, range.start, range.end),
    [filteredExpenses, filteredIncomes, range]
  );

  const activeBudgetLimit =
    preset === 'today'
      ? budgets.daily
      : preset === 'this_week'
        ? budgets.weekly
        : preset === 'this_year'
          ? budgets.yearly
          : budgets.monthly;
  const budgetUsedPct =
    activeBudgetLimit > 0 ? Math.round((totalSpent / activeBudgetLimit) * 1000) / 10 : 0;

  const budgetAlerts = useMemo(
    () =>
      evaluateBudgetAlerts(expenses, budgets, categories, settings).filter(
        (a) => a.level !== 'ok'
      ),
    [expenses, budgets, categories, settings]
  );

  const recentTransactions = useMemo(() => {
    const combined = [
      ...filteredExpenses.map((e) => ({
        id: e.id,
        kind: 'expense' as const,
        title: e.title,
        amount: e.amount,
        date: e.date,
        method: e.paymentMethod,
        category: categories.find((c) => c.id === e.categoryId),
      })),
      ...filteredIncomes.map((i) => ({
        id: i.id,
        kind: 'income' as const,
        title: i.title,
        amount: i.amount,
        date: i.date,
        method: i.source,
        category: undefined,
      })),
    ];
    return combined.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  }, [filteredExpenses, filteredIncomes, categories]);

  const cur = settings.currency;

  return (
    <div className="space-y-5">
      {/* Minimal Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <TimeFilterBar
          presets={DASHBOARD_PRESETS}
          preset={preset}
          onPresetChange={setPreset}
          customStart={customStart}
          customEnd={customEnd}
          onCustomStartChange={setCustomStart}
          onCustomEndChange={setCustomEnd}
          labelOverrides={DASHBOARD_LABELS}
        />

        <div className="flex items-center gap-2">
          <button onClick={onAddIncome} className="btn-secondary py-1.5 px-3 text-xs">
            <Plus className="w-3.5 h-3.5 text-emerald-500" />
            Income
          </button>
          <button onClick={onAddExpense} className="btn-primary py-1.5 px-3 text-xs">
            <Plus className="w-3.5 h-3.5" />
            Expense
          </button>
        </div>
      </div>

      {/* Budget Alert Banner */}
      {settings.budgetAlertsEnabled && budgetAlerts.length > 0 && (
        <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate">{budgetAlerts[0].message}</span>
          </div>
          <button
            onClick={() => setActiveSection('budgets')}
            className="font-semibold text-amber-700 dark:text-amber-300 hover:underline shrink-0 cursor-pointer"
          >
            Budgets →
          </button>
        </div>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Spent</span>
            <ArrowUpRight className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
            {formatMoney(totalSpent, cur)}
          </div>
        </div>

        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Received</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
            {formatMoney(totalReceived, cur)}
          </div>
        </div>

        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Balance</span>
            <Wallet className="w-4 h-4 text-indigo-500" />
          </div>
          <div
            className={`text-xl sm:text-2xl font-bold font-mono mt-1.5 ${
              currentAvailableBalance >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-500'
            }`}
          >
            {formatMoney(currentAvailableBalance, cur)}
          </div>
        </div>

        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Savings</span>
            <PiggyBank className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
            {formatMoney(totalGoalSavings, cur)}
          </div>
        </div>
      </div>

      {/* Compact Secondary Metrics */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="card-surface p-3.5">
          <div className="text-[11px] text-slate-400">Avg Daily</div>
          <div className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
            {formatMoney(avgDaily, cur)}
          </div>
        </div>
        <div className="card-surface p-3.5">
          <div className="text-[11px] text-slate-400">Avg Weekly</div>
          <div className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
            {formatMoney(avgWeekly, cur)}
          </div>
        </div>
        <div className="card-surface p-3.5">
          <div className="text-[11px] text-slate-400">Avg Monthly</div>
          <div className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
            {formatMoney(avgMonthly, cur)}
          </div>
        </div>
        <div className="card-surface p-3.5">
          <div className="text-[11px] text-slate-400">Top Category</div>
          <div className="text-xs font-bold text-slate-900 dark:text-white mt-1 truncate">
            {highestCategory ? highestCategory.category.name : '—'}
          </div>
        </div>
        <div className="card-surface p-3.5">
          <div className="text-[11px] text-slate-400">Transactions</div>
          <div className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
            {filteredExpenses.length + filteredIncomes.length}
          </div>
        </div>
        <div className="card-surface p-3.5">
          <div className="text-[11px] text-slate-400">Budget Used</div>
          <div className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
            {activeBudgetLimit > 0 ? `${budgetUsedPct}%` : '—'}
          </div>
        </div>
      </div>

      {/* Budget Progress Bar (only when set) */}
      {activeBudgetLimit > 0 && (
        <div className="card-surface p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-sans font-semibold text-slate-700 dark:text-slate-200">
              Budget
            </span>
            <span className="text-slate-500">
              {formatMoney(totalSpent, cur)} / {formatMoney(activeBudgetLimit, cur)} ({budgetUsedPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                budgetUsedPct >= 100
                  ? 'bg-rose-500'
                  : budgetUsedPct >= 90
                    ? 'bg-orange-500'
                    : budgetUsedPct >= 75
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, budgetUsedPct)}%` }}
            />
          </div>
        </div>
      )}

      {/* Expense Graph & Category Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 card-surface p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Expense Graph
            </h3>
            <div className="flex items-center gap-2">
              <div className="flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setGraphMode('bar')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    graphMode === 'bar'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  Bar
                </button>
                <button
                  type="button"
                  onClick={() => setGraphMode('line')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    graphMode === 'line'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  Line
                </button>
              </div>
              <button
                onClick={() => setActiveSection('analytics')}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Analytics →
              </button>
            </div>
          </div>
          <SpendingTrendChart buckets={trendBuckets} currency={cur} mode={graphMode} />
        </div>

        <div className="lg:col-span-5 card-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              By Category
            </h3>
            <button
              onClick={() => setActiveSection('categories')}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Categories →
            </button>
          </div>
          <InteractivePieDonutChart
            stats={catStats}
            currency={cur}
            variant="donut"
            emptyText="No expenses yet."
          />
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card-surface p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Recent
          </h3>
          <button
            onClick={() => setActiveSection('history')}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            History →
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            No transactions yet. Click + Add Expense or + Income to start.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTransactions.map((tx) => (
              <div key={`${tx.kind}_${tx.id}`} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor:
                        tx.kind === 'income'
                          ? 'rgba(16, 185, 129, 0.12)'
                          : `${tx.category?.color || '#64748b'}18`,
                      color: tx.kind === 'income' ? '#10b981' : tx.category?.color || '#64748b',
                    }}
                  >
                    {tx.kind === 'income' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <CategoryIcon icon={tx.category?.icon || 'Package'} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {tx.title}
                    </div>
                    <div className="text-xs text-slate-400">
                      {tx.kind === 'income' ? tx.method : tx.category?.name} ·{' '}
                      <span className="font-mono">{formatDisplayDate(tx.date, settings.dateFormat)}</span>
                    </div>
                  </div>
                </div>
                <div
                  className={`text-sm font-bold font-mono shrink-0 ${
                    tx.kind === 'income'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {tx.kind === 'income' ? '+' : '-'}
                  {formatMoney(tx.amount, cur)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
