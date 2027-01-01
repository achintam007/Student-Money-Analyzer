import React, { useMemo, useState } from 'react';
import { BarChart3, PieChart, TrendingUp, Award } from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { TimeFilterPreset } from '../types/finance';
import {
  buildTrendBuckets,
  computeCategoryStats,
  formatDisplayDate,
  formatMoney,
  getLocalDateKey,
  resolveDateRange,
  shiftDateKey,
} from '../utils/financeUtils';
import { TimeFilterBar } from '../components/common/TimeFilterBar';
import {
  CategoryComparisonBars,
  InteractivePieDonutChart,
  SpendingTrendChart,
} from '../components/charts/FinanceCharts';

const ANALYTICS_PRESETS: TimeFilterPreset[] = [
  'today',
  'this_week',
  'last_week',
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'last_year',
  'custom',
];

export const AnalyticsPage: React.FC = () => {
  const { expenses, incomes, categories, settings } = useFinanceStore();

  const today = getLocalDateKey();
  const [preset, setPreset] = useState<TimeFilterPreset>('this_month');
  const [customStart, setCustomStart] = useState(shiftDateKey(today, -30));
  const [customEnd, setCustomEnd] = useState(today);
  const [distChartType, setDistChartType] = useState<'donut' | 'pie'>('donut');
  const [trendMode, setTrendMode] = useState<'line' | 'bar'>('bar');
  const [selectedCatTrendId, setSelectedCatTrendId] = useState<string>(
    categories[0]?.id || 'cat_food'
  );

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

  const catStats = useMemo(
    () => computeCategoryStats(filteredExpenses, prevExpenses, categories),
    [filteredExpenses, prevExpenses, categories]
  );

  const activeCategories = catStats.filter((c) => c.total > 0);
  const highestCat = activeCategories[0] || null;
  const lowestCat = activeCategories.length > 0 ? activeCategories[activeCategories.length - 1] : null;

  const trendBuckets = useMemo(
    () => buildTrendBuckets(filteredExpenses, filteredIncomes, range.start, range.end),
    [filteredExpenses, filteredIncomes, range]
  );

  // Weekly / Monthly / Yearly quick comparisons from actual data
  const comparisonSummaries = useMemo(() => {
    const rThisWk = resolveDateRange('this_week');
    const rLastWk = resolveDateRange('last_week');
    const rThisMo = resolveDateRange('this_month');
    const rLastMo = resolveDateRange('last_month');
    const rThisYr = resolveDateRange('this_year');
    const rLastYr = resolveDateRange('last_year');
    const sum = (s: string, e: string) =>
      expenses.filter((x) => x.date >= s && x.date <= e).reduce((a, b) => a + b.amount, 0);

    return [
      {
        label: 'Weekly Comparison',
        currName: 'This Week',
        currVal: sum(rThisWk.start, rThisWk.end),
        prevName: 'Last Week',
        prevVal: sum(rLastWk.start, rLastWk.end),
      },
      {
        label: 'Monthly Comparison',
        currName: 'This Month',
        currVal: sum(rThisMo.start, rThisMo.end),
        prevName: 'Last Month',
        prevVal: sum(rLastMo.start, rLastMo.end),
      },
      {
        label: 'Yearly Comparison',
        currName: 'This Year',
        currVal: sum(rThisYr.start, rThisYr.end),
        prevName: 'Last Year',
        prevVal: sum(rLastYr.start, rLastYr.end),
      },
    ];
  }, [expenses]);

  // Selected category trend over chosen date range
  const categoryTrendBuckets = useMemo(() => {
    const catExpenses = filteredExpenses.filter((e) => e.categoryId === selectedCatTrendId);
    return buildTrendBuckets(catExpenses, [], range.start, range.end);
  }, [filteredExpenses, selectedCatTrendId, range]);

  const cur = settings.currency;

  return (
    <div className="space-y-6">
      {/* Time Filter Bar */}
      <div className="card-surface p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-500" />
            Analytics
          </h2>
          <span className="text-xs text-slate-400 font-mono">
            {formatDisplayDate(range.start, settings.dateFormat)} —{' '}
            {formatDisplayDate(range.end, settings.dateFormat)}
          </span>
        </div>
        <TimeFilterBar
          presets={ANALYTICS_PRESETS}
          preset={preset}
          onPresetChange={setPreset}
          customStart={customStart}
          customEnd={customEnd}
          onCustomStartChange={setCustomStart}
          onCustomEndChange={setCustomEnd}
        />
      </div>

      {/* Period Comparisons: Weekly / Monthly / Yearly */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {comparisonSummaries.map((c) => {
          const delta =
            c.prevVal > 0 ? Math.round(((c.currVal - c.prevVal) / c.prevVal) * 100) : null;
          return (
            <div key={c.label} className="card-surface p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {c.label}
                </span>
                {delta !== null && (
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                      delta > 0
                        ? 'bg-rose-500/10 text-rose-500'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {delta > 0 ? `+${delta}%` : `${delta}%`}
                  </span>
                )}
              </div>
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-[11px] text-slate-400">{c.currName}</div>
                  <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                    {formatMoney(c.currVal, cur)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">{c.prevName}</div>
                  <div className="text-sm font-semibold font-mono text-slate-500">
                    {formatMoney(c.prevVal, cur)}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* A. Expense Distribution (Pie & Donut) + B. Spending Trends (Line & Bar) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 card-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-500" />
              Expense Distribution
            </h3>
            <div className="flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDistChartType('donut')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  distChartType === 'donut'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                Donut
              </button>
              <button
                type="button"
                onClick={() => setDistChartType('pie')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  distChartType === 'pie'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                Pie
              </button>
            </div>
          </div>

          <InteractivePieDonutChart
            stats={catStats}
            currency={cur}
            variant={distChartType}
          />
        </div>

        <div className="lg:col-span-7 card-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              Spending Trends Over Time
            </h3>
            <div className="flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTrendMode('bar')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  trendMode === 'bar'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                Bar Chart
              </button>
              <button
                type="button"
                onClick={() => setTrendMode('line')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  trendMode === 'line'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                Line Chart
              </button>
            </div>
          </div>

          <SpendingTrendChart
            buckets={trendBuckets}
            currency={cur}
            mode={trendMode}
            showIncome={trendMode === 'bar'}
          />
        </div>
      </div>

      {/* C. Category Comparison & Category Expenditure Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 card-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              Category Comparison
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-rose-500/8 border border-rose-500/20">
              <div className="text-[11px] font-medium text-rose-500">Highest Spending</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                {highestCat ? highestCat.category.name : '—'}
              </div>
              <div className="text-xs font-mono text-slate-500">
                {highestCat ? `${formatMoney(highestCat.total, cur)} (${highestCat.percent}%)` : ''}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-500/8 border border-emerald-500/20">
              <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Lowest Active
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                {lowestCat ? lowestCat.category.name : '—'}
              </div>
              <div className="text-xs font-mono text-slate-500">
                {lowestCat ? `${formatMoney(lowestCat.total, cur)} (${lowestCat.percent}%)` : ''}
              </div>
            </div>
          </div>

          <CategoryComparisonBars stats={catStats} currency={cur} />
        </div>

        <div className="lg:col-span-6 card-surface p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Category Expenditure Trend
            </h3>
            <select
              value={selectedCatTrendId}
              onChange={(e) => setSelectedCatTrendId(e.target.value)}
              className="input-base text-xs py-1.5 w-auto cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <SpendingTrendChart buckets={categoryTrendBuckets} currency={cur} mode="line" />
        </div>
      </div>
    </div>
  );
};
