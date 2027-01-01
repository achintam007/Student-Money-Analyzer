import {
  BudgetAlertItem,
  BudgetSettings,
  CurrencyCode,
  DateFormatOption,
  ExpenseRecord,
  IncomeRecord,
  SmartInsight,
  SpendingCategory,
  TimeFilterPreset,
  UserSettings,
} from '../types/finance';

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; locale: string; label: string }> = {
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹) — Indian Rupee' },
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($) — US Dollar' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR (€) — Euro' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP (£) — British Pound' },
};

export function formatMoney(amount: number, currency: CurrencyCode = 'INR', compact = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const meta = CURRENCY_META[currency] || CURRENCY_META.INR;
  try {
    if (compact && Math.abs(safe) >= 100000) {
      return new Intl.NumberFormat(meta.locale, {
        style: 'currency',
        currency,
        notation: 'compact',
        maximumFractionDigits: 1,
      }).format(safe);
    }
    const hasDecimals = Math.abs(safe % 1) > 0.001;
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `${meta.symbol}${safe.toFixed(0)}`;
  }
}

export function getLocalDateKey(dateInput: Date = new Date()): string {
  const y = dateInput.getFullYear();
  const m = String(dateInput.getMonth() + 1).padStart(2, '0');
  const d = String(dateInput.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(baseKey: string, deltaDays: number): string {
  const [y, m, d] = baseKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

export function formatDisplayDate(dateKey: string, format: DateFormatOption = 'DD/MM/YYYY'): string {
  if (!dateKey) return '';
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const [y, m, d] = parts;
  if (format === 'MM/DD/YYYY') return `${m}/${d}/${y}`;
  if (format === 'YYYY-MM-DD') return `${y}-${m}-${d}`;
  return `${d}/${m}/${y}`;
}

export function daysBetweenInclusive(startKey: string, endKey: string): number {
  const [sy, sm, sd] = startKey.split('-').map(Number);
  const [ey, em, ed] = endKey.split('-').map(Number);
  const s = new Date(sy, sm - 1, sd);
  const e = new Date(ey, em - 1, ed);
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000);
  return Math.max(1, diff + 1);
}

export const TIME_FILTER_LABELS: Record<TimeFilterPreset, string> = {
  today: 'Today',
  this_week: 'This Week',
  last_week: 'Last Week',
  this_month: 'This Month',
  last_month: 'Last Month',
  last_3_months: 'Last 3 Months',
  last_6_months: 'Last 6 Months',
  this_year: 'This Year',
  last_year: 'Last Year',
  custom: 'Custom Range',
};

export function resolveDateRange(
  preset: TimeFilterPreset,
  customStart?: string,
  customEnd?: string
): { start: string; end: string; prevStart: string; prevEnd: string; label: string } {
  const now = new Date();
  const today = getLocalDateKey(now);

  let start = today;
  let end = today;
  let prevStart = shiftDateKey(today, -1);
  let prevEnd = prevStart;

  if (preset === 'today') {
    start = today;
    end = today;
    prevStart = shiftDateKey(today, -1);
    prevEnd = prevStart;
  } else if (preset === 'this_week') {
    const day = now.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);
    start = getLocalDateKey(monday);
    end = today;
    prevStart = shiftDateKey(start, -7);
    prevEnd = shiftDateKey(start, -1);
  } else if (preset === 'last_week') {
    const day = now.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const thisMonday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);
    const thisMonKey = getLocalDateKey(thisMonday);
    start = shiftDateKey(thisMonKey, -7);
    end = shiftDateKey(thisMonKey, -1);
    prevStart = shiftDateKey(start, -7);
    prevEnd = shiftDateKey(start, -1);
  } else if (preset === 'this_month') {
    start = getLocalDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
    end = today;
    const pmStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const pmEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    prevStart = getLocalDateKey(pmStart);
    prevEnd = getLocalDateKey(pmEnd);
  } else if (preset === 'last_month') {
    const lmStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lmEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    start = getLocalDateKey(lmStart);
    end = getLocalDateKey(lmEnd);
    prevStart = getLocalDateKey(new Date(now.getFullYear(), now.getMonth() - 2, 1));
    prevEnd = getLocalDateKey(new Date(now.getFullYear(), now.getMonth() - 1, 0));
  } else if (preset === 'last_3_months') {
    start = getLocalDateKey(new Date(now.getFullYear(), now.getMonth() - 2, 1));
    end = today;
    prevStart = getLocalDateKey(new Date(now.getFullYear(), now.getMonth() - 5, 1));
    prevEnd = getLocalDateKey(new Date(now.getFullYear(), now.getMonth() - 2, 0));
  } else if (preset === 'last_6_months') {
    start = getLocalDateKey(new Date(now.getFullYear(), now.getMonth() - 5, 1));
    end = today;
    prevStart = getLocalDateKey(new Date(now.getFullYear(), now.getMonth() - 11, 1));
    prevEnd = getLocalDateKey(new Date(now.getFullYear(), now.getMonth() - 5, 0));
  } else if (preset === 'this_year') {
    start = getLocalDateKey(new Date(now.getFullYear(), 0, 1));
    end = today;
    prevStart = getLocalDateKey(new Date(now.getFullYear() - 1, 0, 1));
    prevEnd = getLocalDateKey(new Date(now.getFullYear() - 1, 11, 31));
  } else if (preset === 'last_year') {
    start = getLocalDateKey(new Date(now.getFullYear() - 1, 0, 1));
    end = getLocalDateKey(new Date(now.getFullYear() - 1, 11, 31));
    prevStart = getLocalDateKey(new Date(now.getFullYear() - 2, 0, 1));
    prevEnd = getLocalDateKey(new Date(now.getFullYear() - 2, 11, 31));
  } else if (preset === 'custom') {
    const s = customStart || getLocalDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
    const e = customEnd || today;
    start = s <= e ? s : e;
    end = s <= e ? e : s;
    const span = daysBetweenInclusive(start, end);
    prevEnd = shiftDateKey(start, -1);
    prevStart = shiftDateKey(prevEnd, -(span - 1));
  }

  return {
    start,
    end,
    prevStart,
    prevEnd,
    label: TIME_FILTER_LABELS[preset],
  };
}

export interface CategoryStat {
  category: SpendingCategory;
  total: number;
  count: number;
  percent: number;
  prevTotal: number;
  deltaPercent: number | null;
}

export interface TrendBucket {
  key: string;
  label: string;
  spent: number;
  income: number;
}

export function computeCategoryStats(
  expenses: ExpenseRecord[],
  prevExpenses: ExpenseRecord[],
  categories: SpendingCategory[]
): CategoryStat[] {
  const totalSpent = expenses.reduce((acc, e) => acc + e.amount, 0);
  const byCat = new Map<string, { total: number; count: number }>();
  const prevByCat = new Map<string, number>();

  for (const e of expenses) {
    const cur = byCat.get(e.categoryId) || { total: 0, count: 0 };
    byCat.set(e.categoryId, { total: cur.total + e.amount, count: cur.count + 1 });
  }
  for (const e of prevExpenses) {
    prevByCat.set(e.categoryId, (prevByCat.get(e.categoryId) || 0) + e.amount);
  }

  return categories
    .map((category) => {
      const info = byCat.get(category.id) || { total: 0, count: 0 };
      const prevTotal = prevByCat.get(category.id) || 0;
      const deltaPercent =
        prevTotal > 0 ? Math.round(((info.total - prevTotal) / prevTotal) * 100) : null;
      return {
        category,
        total: info.total,
        count: info.count,
        percent: totalSpent > 0 ? Math.round((info.total / totalSpent) * 1000) / 10 : 0,
        prevTotal,
        deltaPercent,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export function buildTrendBuckets(
  expenses: ExpenseRecord[],
  incomes: IncomeRecord[],
  start: string,
  end: string
): TrendBucket[] {
  const spanDays = daysBetweenInclusive(start, end);

  // If <= 35 days, bucket by day; if <= 140 days, bucket by week; otherwise bucket by month
  if (spanDays <= 35) {
    const buckets: TrendBucket[] = [];
    for (let i = 0; i < spanDays; i++) {
      const key = shiftDateKey(start, i);
      const [, m, d] = key.split('-');
      buckets.push({
        key,
        label: `${d}/${m}`,
        spent: 0,
        income: 0,
      });
    }
    const map = new Map(buckets.map((b) => [b.key, b]));
    for (const e of expenses) {
      const b = map.get(e.date);
      if (b) b.spent += e.amount;
    }
    for (const inc of incomes) {
      const b = map.get(inc.date);
      if (b) b.income += inc.amount;
    }
    return buckets;
  }

  if (spanDays <= 140) {
    const buckets: TrendBucket[] = [];
    let cursor = start;
    let wkIdx = 1;
    while (cursor <= end) {
      const wkEnd = shiftDateKey(cursor, 6) <= end ? shiftDateKey(cursor, 6) : end;
      buckets.push({
        key: `${cursor}..${wkEnd}`,
        label: `W${wkIdx} (${cursor.slice(5)})`,
        spent: 0,
        income: 0,
      });
      cursor = shiftDateKey(cursor, 7);
      wkIdx++;
    }
    for (const e of expenses) {
      const b = buckets.find((x) => {
        const [bs, be] = x.key.split('..');
        return e.date >= bs && e.date <= be;
      });
      if (b) b.spent += e.amount;
    }
    for (const inc of incomes) {
      const b = buckets.find((x) => {
        const [bs, be] = x.key.split('..');
        return inc.date >= bs && inc.date <= be;
      });
      if (b) b.income += inc.amount;
    }
    return buckets;
  }

  // Monthly buckets
  const [sy, sm] = start.split('-').map(Number);
  const [ey, em] = end.split('-').map(Number);
  const buckets: TrendBucket[] = [];
  let y = sy;
  let m = sm;
  while (y < ey || (y === ey && m <= em)) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    const dt = new Date(y, m - 1, 1);
    buckets.push({
      key,
      label: dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      spent: 0,
      income: 0,
    });
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  const map = new Map(buckets.map((b) => [b.key, b]));
  for (const e of expenses) {
    const b = map.get(e.date.slice(0, 7));
    if (b) b.spent += e.amount;
  }
  for (const inc of incomes) {
    const b = map.get(inc.date.slice(0, 7));
    if (b) b.income += inc.amount;
  }
  return buckets;
}

export function evaluateBudgetAlerts(
  allExpenses: ExpenseRecord[],
  budgets: BudgetSettings,
  categories: SpendingCategory[],
  settings: UserSettings
): BudgetAlertItem[] {
  const alerts: BudgetAlertItem[] = [];
  const todayRange = resolveDateRange('today');
  const weekRange = resolveDateRange('this_week');
  const monthRange = resolveDateRange('this_month');
  const yearRange = resolveDateRange('this_year');

  const sumIn = (s: string, e: string) =>
    allExpenses.filter((tx) => tx.date >= s && tx.date <= e).reduce((acc, tx) => acc + tx.amount, 0);

  const classify = (spent: number, budget: number): BudgetAlertItem['level'] => {
    if (budget <= 0) return 'ok';
    const pct = (spent / budget) * 100;
    if (pct >= 100) return '100';
    if (pct >= 90) return '90';
    if (pct >= 75) return '75';
    if (pct >= 50) return '50';
    return 'ok';
  };

  const makeMsg = (label: string, spent: number, budget: number, pct: number, level: BudgetAlertItem['level']) => {
    const formattedPct = Math.round(pct);
    if (level === '100') {
      return `${label} exceeded (${formattedPct}% — ${formatMoney(spent, settings.currency)} of ${formatMoney(budget, settings.currency)}).`;
    }
    if (level === '90') {
      return `${label} is critically close to limit (${formattedPct}% used).`;
    }
    if (level === '75') {
      return `${label} passed 75% (${formattedPct}% used).`;
    }
    if (level === '50') {
      return `${label} reached halfway (${formattedPct}% used).`;
    }
    return `${label} is within budget (${formattedPct}% used).`;
  };

  const overallChecks: { id: string; label: string; spent: number; budget: number }[] = [
    { id: 'daily', label: 'Daily Budget', spent: sumIn(todayRange.start, todayRange.end), budget: budgets.daily },
    { id: 'weekly', label: 'Weekly Budget', spent: sumIn(weekRange.start, weekRange.end), budget: budgets.weekly },
    { id: 'monthly', label: 'Monthly Budget', spent: sumIn(monthRange.start, monthRange.end), budget: budgets.monthly },
    { id: 'yearly', label: 'Yearly Budget', spent: sumIn(yearRange.start, yearRange.end), budget: budgets.yearly },
  ];

  for (const item of overallChecks) {
    if (item.budget > 0) {
      const pct = (item.spent / item.budget) * 100;
      const level = classify(item.spent, item.budget);
      alerts.push({
        id: item.id,
        scope: 'Overall',
        label: item.label,
        budget: item.budget,
        spent: item.spent,
        percent: Math.round(pct * 10) / 10,
        level,
        message: makeMsg(item.label, item.spent, item.budget, pct, level),
      });
    }
  }

  // Monthly per-category budgets
  const thisMonthExpenses = allExpenses.filter((tx) => tx.date >= monthRange.start && tx.date <= monthRange.end);
  for (const [catId, limit] of Object.entries(budgets.categoryBudgets || {})) {
    if (!limit || limit <= 0) continue;
    const cat = categories.find((c) => c.id === catId);
    if (!cat) continue;
    const spent = thisMonthExpenses
      .filter((tx) => tx.categoryId === catId)
      .reduce((acc, tx) => acc + tx.amount, 0);
    const pct = (spent / limit) * 100;
    const level = classify(spent, limit);
    alerts.push({
      id: `cat_${catId}`,
      scope: 'Category (Monthly)',
      label: cat.name,
      budget: limit,
      spent,
      percent: Math.round(pct * 10) / 10,
      level,
      message: makeMsg(`${cat.name} monthly budget`, spent, limit, pct, level),
    });
  }

  return alerts;
}

export function generateSmartInsights(
  allExpenses: ExpenseRecord[],
  allIncomes: IncomeRecord[],
  categories: SpendingCategory[],
  budgets: BudgetSettings,
  settings: UserSettings
): SmartInsight[] {
  const insights: SmartInsight[] = [];
  if (allExpenses.length === 0) {
    return [
      {
        id: 'empty',
        title: 'No Expense Data Yet',
        detail: 'Record your first expense to generate real-time category, trend, and budget insights.',
        tone: 'info',
      },
    ];
  }

  const cur = settings.currency;
  const thisMonth = resolveDateRange('this_month');
  const monthExpenses = allExpenses.filter((e) => e.date >= thisMonth.start && e.date <= thisMonth.end);
  const prevMonthExpenses = allExpenses.filter((e) => e.date >= thisMonth.prevStart && e.date <= thisMonth.prevEnd);
  const monthIncomes = allIncomes.filter((i) => i.date >= thisMonth.start && i.date <= thisMonth.end);

  const activeSet = monthExpenses.length > 0 ? monthExpenses : allExpenses;
  const catStats = computeCategoryStats(activeSet, prevMonthExpenses, categories).filter((c) => c.total > 0);

  if (catStats.length > 0) {
    const top = catStats[0];
    insights.push({
      id: 'highest_cat',
      title: 'Highest Spending Category',
      detail: `${top.category.name} accounts for ${top.percent}% of spending (${formatMoney(top.total, cur)} across ${top.count} transactions).`,
      tone: top.percent >= 40 ? 'warning' : 'info',
      metric: formatMoney(top.total, cur),
    });

    if (catStats.length > 1) {
      const second = catStats[1];
      insights.push({
        id: 'second_cat',
        title: 'Second-Highest Category',
        detail: `${second.category.name} is your second-highest expense category at ${formatMoney(second.total, cur)} (${second.percent}%).`,
        tone: 'info',
        metric: `${second.percent}%`,
      });
      const lowest = catStats[catStats.length - 1];
      insights.push({
        id: 'lowest_cat',
        title: 'Lowest Active Category',
        detail: `You spent the least on ${lowest.category.name}: ${formatMoney(lowest.total, cur)} (${lowest.count} transaction${lowest.count === 1 ? '' : 's'}).`,
        tone: 'positive',
        metric: formatMoney(lowest.total, cur),
      });
    }
  }

  // Average daily expenditure across this month elapsed days
  const monthSpentTotal = monthExpenses.reduce((acc, e) => acc + e.amount, 0);
  const elapsedDays = daysBetweenInclusive(thisMonth.start, thisMonth.end);
  if (monthExpenses.length > 0) {
    const avgDaily = monthSpentTotal / elapsedDays;
    insights.push({
      id: 'avg_daily',
      title: 'Average Daily Expenditure',
      detail: `Over the ${elapsedDays} day${elapsedDays === 1 ? '' : 's'} of this month, your average spend is ${formatMoney(avgDaily, cur)}/day.`,
      tone: 'info',
      metric: `${formatMoney(avgDaily, cur)}/day`,
    });
  }

  // Most expensive day
  const byDay = new Map<string, number>();
  for (const e of activeSet) {
    byDay.set(e.date, (byDay.get(e.date) || 0) + e.amount);
  }
  const topDayEntry = Array.from(byDay.entries()).sort((a, b) => b[1] - a[1])[0];
  if (topDayEntry) {
    insights.push({
      id: 'expensive_day',
      title: 'Most Expensive Day',
      detail: `Your highest single-day spend was ${formatMoney(topDayEntry[1], cur)} on ${formatDisplayDate(topDayEntry[0], settings.dateFormat)}.`,
      tone: 'warning',
      metric: formatMoney(topDayEntry[1], cur),
    });
  }

  // Most frequent expense title
  const byTitle = new Map<string, { count: number; total: number }>();
  for (const e of allExpenses) {
    const key = e.title.trim();
    const curItem = byTitle.get(key) || { count: 0, total: 0 };
    byTitle.set(key, { count: curItem.count + 1, total: curItem.total + e.amount });
  }
  const freq = Array.from(byTitle.entries()).sort((a, b) => b[1].count - a[1].count || b[1].total - a[1].total)[0];
  if (freq && freq[1].count >= 2) {
    insights.push({
      id: 'most_frequent',
      title: 'Most Frequent Expense',
      detail: `"${freq[0]}" appears ${freq[1].count} times totaling ${formatMoney(freq[1].total, cur)}.`,
      tone: 'info',
      metric: `${freq[1].count}×`,
    });
  }

  // Week-over-week trend
  const thisWeek = resolveDateRange('this_week');
  const thisWkSum = allExpenses.filter((e) => e.date >= thisWeek.start && e.date <= thisWeek.end).reduce((a, b) => a + b.amount, 0);
  const lastWkSum = allExpenses.filter((e) => e.date >= thisWeek.prevStart && e.date <= thisWeek.prevEnd).reduce((a, b) => a + b.amount, 0);
  if (lastWkSum > 0) {
    const diffPct = Math.round(((thisWkSum - lastWkSum) / lastWkSum) * 100);
    insights.push({
      id: 'wow_trend',
      title: diffPct > 0 ? 'Weekly Spending Increased' : 'Weekly Spending Decreased',
      detail:
        diffPct > 0
          ? `You spent ${diffPct}% more this week (${formatMoney(thisWkSum, cur)}) compared to last week (${formatMoney(lastWkSum, cur)}).`
          : `You spent ${Math.abs(diffPct)}% less this week (${formatMoney(thisWkSum, cur)}) compared to last week (${formatMoney(lastWkSum, cur)}).`,
      tone: diffPct > 10 ? 'warning' : 'positive',
      metric: `${diffPct > 0 ? '+' : ''}${diffPct}%`,
    });
  }

  // Category changes vs last month
  if (monthExpenses.length > 0 && prevMonthExpenses.length > 0) {
    const increased = catStats.filter((c) => c.deltaPercent !== null && c.deltaPercent > 0).sort((a, b) => (b.deltaPercent || 0) - (a.deltaPercent || 0))[0];
    const decreased = catStats.filter((c) => c.deltaPercent !== null && c.deltaPercent < 0).sort((a, b) => (a.deltaPercent || 0) - (b.deltaPercent || 0))[0];
    if (increased) {
      insights.push({
        id: 'cat_increase',
        title: `Higher Spend on ${increased.category.name}`,
        detail: `You spent ${increased.deltaPercent}% more on ${increased.category.name} this month (${formatMoney(increased.total, cur)}) vs last month (${formatMoney(increased.prevTotal, cur)}).`,
        tone: 'warning',
        metric: `+${increased.deltaPercent}%`,
      });
    }
    if (decreased) {
      insights.push({
        id: 'cat_decrease',
        title: `Lower Spend on ${decreased.category.name}`,
        detail: `You reduced ${decreased.category.name} spending by ${Math.abs(decreased.deltaPercent || 0)}% this month (${formatMoney(decreased.total, cur)} vs ${formatMoney(decreased.prevTotal, cur)}).`,
        tone: 'positive',
        metric: `${decreased.deltaPercent}%`,
      });
    }
  }

  // Monthly budget check
  if (budgets.monthly > 0) {
    const pct = Math.round((monthSpentTotal / budgets.monthly) * 100);
    const remaining = budgets.monthly - monthSpentTotal;
    insights.push({
      id: 'budget_usage',
      title: pct >= 100 ? 'Monthly Budget Exceeded' : pct >= 85 ? 'Monthly Budget Almost Exhausted' : 'Monthly Budget Health',
      detail:
        pct >= 100
          ? `You exceeded your ${formatMoney(budgets.monthly, cur)} monthly budget by ${formatMoney(Math.abs(remaining), cur)}.`
          : `You have used ${pct}% of your monthly budget with ${formatMoney(remaining, cur)} remaining.`,
      tone: pct >= 100 ? 'danger' : pct >= 75 ? 'warning' : 'positive',
      metric: `${pct}%`,
    });
  }

  // Savings recommendation from income vs expenses
  const monthIncomeTotal = monthIncomes.reduce((a, b) => a + b.amount, 0);
  if (monthIncomeTotal > 0) {
    const net = monthIncomeTotal - monthSpentTotal;
    const rate = Math.round((net / monthIncomeTotal) * 100);
    insights.push({
      id: 'savings_habit',
      title: net >= 0 ? 'Savings Rate This Month' : 'Spending Exceeds Income',
      detail:
        net >= 0
          ? `You retained ${formatMoney(net, cur)} (${rate}% of monthly income). Moving part of this into a savings goal builds long-term stability.`
          : `This month's expenses exceed income by ${formatMoney(Math.abs(net), cur)}. Review top non-essential categories to rebalance.`,
      tone: net >= 0 ? 'positive' : 'danger',
      metric: `${rate}%`,
    });
  }

  return insights;
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
