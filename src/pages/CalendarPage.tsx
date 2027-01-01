import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus, Edit3, Trash2 } from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { ExpenseRecord } from '../types/finance';
import { formatDisplayDate, formatMoney, getLocalDateKey } from '../utils/financeUtils';
import { CategoryIcon } from '../components/icons/CategoryIcon';

interface CalendarPageProps {
  onAddExpenseOnDate: (dateKey: string) => void;
  onEditExpense: (expense: ExpenseRecord) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const CalendarPage: React.FC<CalendarPageProps> = ({
  onAddExpenseOnDate,
  onEditExpense,
}) => {
  const { expenses, categories, deleteExpense, settings } = useFinanceStore();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(getLocalDateKey(now));

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

  const dayTotals = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    for (const e of expenses) {
      if (!e.date.startsWith(monthPrefix)) continue;
      const cur = map.get(e.date) || { total: 0, count: 0 };
      map.set(e.date, { total: cur.total + e.amount, count: cur.count + 1 });
    }
    return map;
  }, [expenses, monthPrefix]);

  const monthTotal = useMemo(() => {
    let sum = 0;
    dayTotals.forEach((v) => {
      sum += v.total;
    });
    return sum;
  }, [dayTotals]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [year, month]);

  const selectedExpenses = useMemo(
    () => expenses.filter((e) => e.date === selectedDate),
    [expenses, selectedDate]
  );
  const selectedDayTotal = selectedExpenses.reduce((a, b) => a + b.amount, 0);

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const cur = settings.currency;
  const todayKey = getLocalDateKey();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Calendar Grid */}
      <div className="lg:col-span-8 card-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-emerald-500" />
              Expense Calendar
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {MONTHS[month]} {year} Total:{' '}
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {formatMoney(monthTotal, cur)}
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="btn-secondary p-2" aria-label="Previous month">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="input-base py-1.5 px-2.5 text-xs w-auto cursor-pointer"
            >
              {MONTHS.map((mName, idx) => (
                <option key={mName} value={idx}>
                  {mName}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="input-base py-1.5 px-2.5 text-xs w-auto cursor-pointer font-mono"
            >
              {Array.from({ length: 7 }, (_, i) => now.getFullYear() - 3 + i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button onClick={nextMonth} className="btn-secondary p-2" aria-label="Next month">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((day, idx) => {
            if (day === null) {
              return <div key={`blank_${idx}`} className="h-16 sm:h-20 rounded-xl bg-slate-50/40 dark:bg-slate-950/30" />;
            }
            const dateKey = `${monthPrefix}-${String(day).padStart(2, '0')}`;
            const info = dayTotals.get(dateKey);
            const isSelected = selectedDate === dateKey;
            const isToday = todayKey === dateKey;

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setSelectedDate(dateKey)}
                className={`h-16 sm:h-20 p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500'
                    : info
                      ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-400'
                      : 'border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs font-mono font-bold ${
                      isToday
                        ? 'px-1.5 py-0.5 rounded-md bg-emerald-600 text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {day}
                  </span>
                  {info && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  )}
                </div>

                {info ? (
                  <div className="text-[10px] sm:text-[11px] font-mono font-semibold text-rose-500 truncate w-full">
                    {formatMoney(info.total, cur, true)}
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-300 dark:text-slate-700">—</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Panel */}
      <div className="lg:col-span-4 card-surface p-5 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs font-medium text-slate-400">Selected Date</div>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-white">
                {formatDisplayDate(selectedDate, settings.dateFormat)}
              </div>
            </div>
            <button
              onClick={() => onAddExpenseOnDate(selectedDate)}
              className="btn-primary py-1.5 px-3 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Day Total</span>
            <span className="text-base font-bold font-mono text-slate-900 dark:text-white">
              {formatMoney(selectedDayTotal, cur)}
            </span>
          </div>

          {selectedExpenses.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No expenses recorded on this date.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-0.5">
              {selectedExpenses.map((exp) => {
                const cat = categories.find((c) => c.id === exp.categoryId);
                return (
                  <div
                    key={exp.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${cat?.color || '#64748b'}18`,
                          color: cat?.color || '#64748b',
                        }}
                      >
                        <CategoryIcon icon={cat?.icon || 'Package'} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {exp.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {cat?.name} · {exp.paymentMethod}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-bold font-mono text-slate-900 dark:text-white mr-1">
                        {formatMoney(exp.amount, cur)}
                      </span>
                      <button
                        onClick={() => onEditExpense(exp)}
                        className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteExpense(exp.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
