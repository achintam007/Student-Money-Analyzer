import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  ArrowUpDown,
  Receipt,
} from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { ExpenseRecord, PaymentMethod } from '../types/finance';
import { formatDisplayDate, formatMoney } from '../utils/financeUtils';
import { CategoryIcon } from '../components/icons/CategoryIcon';

interface ExpensesPageProps {
  onAddExpense: () => void;
  onEditExpense: (expense: ExpenseRecord) => void;
}

const PAYMENT_OPTIONS: ('ALL' | PaymentMethod)[] = [
  'ALL',
  'UPI',
  'Cash',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Other',
];

export const ExpensesPage: React.FC<ExpensesPageProps> = ({
  onAddExpense,
  onEditExpense,
}) => {
  const { expenses, categories, deleteExpense, settings } = useFinanceStore();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | PaymentMethod>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc' | 'category'>('date_desc');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = expenses.filter((e) => {
      if (categoryFilter !== 'ALL' && e.categoryId !== categoryFilter) return false;
      if (paymentFilter !== 'ALL' && e.paymentMethod !== paymentFilter) return false;
      if (fromDate && e.date < fromDate) return false;
      if (toDate && e.date > toDate) return false;
      if (q) {
        const catName = categories.find((c) => c.id === e.categoryId)?.name.toLowerCase() || '';
        const match =
          e.title.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.notes.toLowerCase().includes(q) ||
          catName.includes(q);
        if (!match) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'date_desc') return b.date.localeCompare(a.date);
      if (sortBy === 'date_asc') return a.date.localeCompare(b.date);
      if (sortBy === 'amount_desc') return b.amount - a.amount;
      if (sortBy === 'amount_asc') return a.amount - b.amount;
      const ca = categories.find((c) => c.id === a.categoryId)?.name || '';
      const cb = categories.find((c) => c.id === b.categoryId)?.name || '';
      return ca.localeCompare(cb);
    });
  }, [expenses, categories, search, categoryFilter, paymentFilter, fromDate, toDate, sortBy]);

  const totalFiltered = useMemo(
    () => filtered.reduce((acc, e) => acc + e.amount, 0),
    [filtered]
  );

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="card-surface p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-500" />
            Expenses ({filtered.length})
          </h2>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            {formatMoney(totalFiltered, settings.currency)}
          </p>
        </div>

        <button onClick={onAddExpense} className="btn-primary py-1.5 px-3 text-xs">
          <Plus className="w-3.5 h-3.5" />
          Add Expense
        </button>
      </div>

      {/* Filters Bar */}
      <div className="card-surface p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, category, notes..."
            className="input-base !pl-10 text-xs py-2"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="input-base text-xs py-2 cursor-pointer"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as 'ALL' | PaymentMethod)}
          className="input-base text-xs py-2 cursor-pointer"
        >
          {PAYMENT_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p === 'ALL' ? 'All Payment Methods' : p}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="input-base text-xs py-2 px-2"
            title="From date"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="input-base text-xs py-2 px-2"
            title="To date"
          />
        </div>

        <div className="relative">
          <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="input-base !pl-8 text-xs py-2 cursor-pointer"
          >
            <option value="date_desc">Date: Newest</option>
            <option value="date_asc">Date: Oldest</option>
            <option value="amount_desc">Amount: High to Low</option>
            <option value="amount_asc">Amount: Low to High</option>
            <option value="category">Category (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Expense Table */}
      <div className="card-surface overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No matching expenses found. Try adjusting filters or click Add Expense.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Expense</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((exp) => {
                  const cat = categories.find((c) => c.id === exp.categoryId);
                  return (
                    <tr
                      key={exp.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {exp.title}
                        </div>
                        {(exp.description || exp.notes) && (
                          <div className="text-xs text-slate-400 truncate mt-0.5">
                            {exp.description || exp.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                          style={{
                            backgroundColor: `${cat?.color || '#64748b'}18`,
                            color: cat?.color || '#64748b',
                          }}
                        >
                          <CategoryIcon icon={cat?.icon || 'Package'} className="w-3.5 h-3.5" />
                          {cat?.name || 'Uncategorized'}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                        {exp.paymentMethod}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs font-mono text-slate-500">
                        {formatDisplayDate(exp.date, settings.dateFormat)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right font-bold font-mono text-slate-900 dark:text-white">
                        {formatMoney(exp.amount, settings.currency)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onEditExpense(exp)}
                            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteExpense(exp.id)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
