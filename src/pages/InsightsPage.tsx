import React, { useMemo } from 'react';
import { Sparkles, TrendingUp, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { generateSmartInsights } from '../utils/financeUtils';

export const InsightsPage: React.FC = () => {
  const { expenses, incomes, categories, budgets, settings } = useFinanceStore();

  const insights = useMemo(
    () => generateSmartInsights(expenses, incomes, categories, budgets, settings),
    [expenses, incomes, categories, budgets, settings]
  );

  const toneBadge = (tone: 'info' | 'positive' | 'warning' | 'danger') => {
    if (tone === 'positive') {
      return {
        bg: 'bg-emerald-500/10 border-emerald-500/20',
        iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
        Icon: CheckCircle2,
      };
    }
    if (tone === 'warning') {
      return {
        bg: 'bg-amber-500/10 border-amber-500/25',
        iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
        Icon: AlertTriangle,
      };
    }
    if (tone === 'danger') {
      return {
        bg: 'bg-rose-500/10 border-rose-500/25',
        iconBg: 'bg-rose-500/15 text-rose-500',
        Icon: AlertTriangle,
      };
    }
    return {
      bg: 'bg-indigo-500/8 border-indigo-500/20',
      iconBg: 'bg-indigo-500/15 text-indigo-500',
      Icon: TrendingUp,
    };
  };

  return (
    <div className="space-y-5">
      <div className="card-surface p-5 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-500" />
          Smart Insights
        </h2>
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 font-mono">
          <Info className="w-3.5 h-3.5" />
          {expenses.length} expenses · {incomes.length} incomes
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((ins) => {
          const style = toneBadge(ins.tone);
          const Icon = style.Icon;
          return (
            <div key={ins.id} className={`card-surface p-5 border ${style.bg} space-y-2.5`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className={`p-2 rounded-xl ${style.iconBg}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {ins.title}
                  </h3>
                </div>
                {ins.metric && (
                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shrink-0">
                    {ins.metric}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {ins.detail}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
