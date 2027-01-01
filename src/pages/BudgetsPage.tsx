import React, { useMemo, useState } from 'react';
import { Target, AlertTriangle, CheckCircle2, Trash2, Edit3, Plus } from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { evaluateBudgetAlerts, formatMoney, resolveDateRange } from '../utils/financeUtils';
import { CategoryIcon } from '../components/icons/CategoryIcon';

export const BudgetsPage: React.FC = () => {
  const {
    expenses,
    categories,
    budgets,
    settings,
    updateBudgets,
    setCategoryBudget,
    deleteCategoryBudget,
  } = useFinanceStore();

  const [dailyInput, setDailyInput] = useState(String(budgets.daily || ''));
  const [weeklyInput, setWeeklyInput] = useState(String(budgets.weekly || ''));
  const [monthlyInput, setMonthlyInput] = useState(String(budgets.monthly || ''));
  const [yearlyInput, setYearlyInput] = useState(String(budgets.yearly || ''));
  const [savedBanner, setSavedBanner] = useState(false);

  const [selectedCatId, setSelectedCatId] = useState(categories[0]?.id || 'cat_food');
  const [catLimitInput, setCatLimitInput] = useState('');

  const cur = settings.currency;

  const alerts = useMemo(
    () => evaluateBudgetAlerts(expenses, budgets, categories, settings),
    [expenses, budgets, categories, settings]
  );

  const activeWarnings = alerts.filter((a) => {
    if (a.level === '100' && settings.alertAt100) return true;
    if (a.level === '90' && settings.alertAt90) return true;
    if (a.level === '75' && settings.alertAt75) return true;
    if (a.level === '50' && settings.alertAt50) return true;
    return false;
  });

  const handleSaveOverall = (e: React.FormEvent) => {
    e.preventDefault();
    updateBudgets({
      daily: Math.max(0, parseFloat(dailyInput) || 0),
      weekly: Math.max(0, parseFloat(weeklyInput) || 0),
      monthly: Math.max(0, parseFloat(monthlyInput) || 0),
      yearly: Math.max(0, parseFloat(yearlyInput) || 0),
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 1800);
  };

  const handleAddCatBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(catLimitInput);
    if (!Number.isFinite(num) || num <= 0) return;
    setCategoryBudget(selectedCatId, num);
    setCatLimitInput('');
  };

  const monthRange = resolveDateRange('this_month');
  const monthExpenses = useMemo(
    () => expenses.filter((tx) => tx.date >= monthRange.start && tx.date <= monthRange.end),
    [expenses, monthRange]
  );

  const barColor = (pct: number) =>
    pct >= 100
      ? 'bg-rose-500'
      : pct >= 90
        ? 'bg-orange-500'
        : pct >= 75
          ? 'bg-amber-500'
          : pct >= 50
            ? 'bg-sky-500'
            : 'bg-emerald-500';

  const badgeStyle = (level: string) =>
    level === '100'
      ? 'bg-rose-500/15 text-rose-500'
      : level === '90'
        ? 'bg-orange-500/15 text-orange-500'
        : level === '75'
          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
          : level === '50'
            ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';

  return (
    <div className="space-y-6">
      {/* Warning Alerts */}
      {settings.budgetAlertsEnabled && activeWarnings.length > 0 && (
        <div className="card-surface p-5 space-y-2.5 border-amber-500/30">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-4 h-4" />
            Active Budget Threshold Alerts ({activeWarnings.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {activeWarnings.map((a) => (
              <div
                key={a.id}
                className={`p-3 rounded-xl text-xs font-medium flex items-center justify-between gap-2 ${badgeStyle(
                  a.level
                )}`}
              >
                <span>{a.message}</span>
                <span className="font-mono font-bold shrink-0">{a.percent}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Overall Budgets Configurator */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-500" />
            Overall Budgets
          </h2>
          {savedBanner && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              Saved
            </span>
          )}
        </div>

        <form onSubmit={handleSaveOverall} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Daily ({cur})</label>
            <input
              type="number"
              min="0"
              value={dailyInput}
              onChange={(e) => setDailyInput(e.target.value)}
              placeholder="0"
              className="input-base font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Weekly ({cur})</label>
            <input
              type="number"
              min="0"
              value={weeklyInput}
              onChange={(e) => setWeeklyInput(e.target.value)}
              placeholder="0"
              className="input-base font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Monthly ({cur})</label>
            <input
              type="number"
              min="0"
              value={monthlyInput}
              onChange={(e) => setMonthlyInput(e.target.value)}
              placeholder="0"
              className="input-base font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Yearly ({cur})</label>
            <input
              type="number"
              min="0"
              value={yearlyInput}
              onChange={(e) => setYearlyInput(e.target.value)}
              placeholder="0"
              className="input-base font-mono"
            />
          </div>
          <button type="submit" className="btn-primary h-10">
            Save Budgets
          </button>
        </form>

        {/* Overall Progress Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {alerts
            .filter((a) => a.scope === 'Overall')
            .map((item) => {
              const remaining = item.budget - item.spent;
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.label}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${badgeStyle(item.level)}`}>
                      {item.percent}% used
                    </span>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor(item.percent)}`}
                      style={{ width: `${Math.min(100, item.percent)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                    <span>
                      Spent: <strong className="text-slate-900 dark:text-white">{formatMoney(item.spent, cur)}</strong> / {formatMoney(item.budget, cur)}
                    </span>
                    <span className={remaining < 0 ? 'text-rose-500 font-bold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
                      {remaining < 0
                        ? `Over by ${formatMoney(Math.abs(remaining), cur)}`
                        : `${formatMoney(remaining, cur)} left`}
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Category Budgets */}
      <div className="card-surface p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Category Budgets
        </h3>

        <form onSubmit={handleAddCatBudget} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
            <select
              value={selectedCatId}
              onChange={(e) => setSelectedCatId(e.target.value)}
              className="input-base cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="w-40">
            <label className="block text-xs font-medium text-slate-500 mb-1">Monthly Limit ({cur})</label>
            <input
              type="number"
              min="1"
              required
              value={catLimitInput}
              onChange={(e) => setCatLimitInput(e.target.value)}
              placeholder="e.g. 3000"
              className="input-base font-mono"
            />
          </div>
          <button type="submit" className="btn-primary h-10">
            <Plus className="w-4 h-4" />
            Set Limit
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {Object.entries(budgets.categoryBudgets).length === 0 ? (
            <div className="col-span-full py-6 text-center text-sm text-slate-400">
              No category budgets set yet.
            </div>
          ) : (
            Object.entries(budgets.categoryBudgets).map(([catId, limit]) => {
              const cat = categories.find((c) => c.id === catId);
              if (!cat || limit <= 0) return null;
              const spent = monthExpenses
                .filter((tx) => tx.categoryId === catId)
                .reduce((a, b) => a + b.amount, 0);
              const pct = Math.round((spent / limit) * 1000) / 10;
              const remaining = limit - spent;
              return (
                <div
                  key={catId}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                      >
                        <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {cat.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => {
                          setSelectedCatId(catId);
                          setCatLimitInput(String(limit));
                        }}
                        className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                        title="Edit limit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteCategoryBudget(catId)}
                        className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Remove budget"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor(pct)}`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-500">
                      {formatMoney(spent, cur)} / {formatMoney(limit, cur)} ({pct}%)
                    </span>
                    <span className={remaining < 0 ? 'text-rose-500 font-bold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
                      {remaining < 0
                        ? `-${formatMoney(Math.abs(remaining), cur)}`
                        : `${formatMoney(remaining, cur)} left`}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
