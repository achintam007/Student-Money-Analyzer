import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  History,
  ArrowDownLeft,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { PaymentMethod } from '../types/finance';
import {
  exportRowsToCsv,
  formatDisplayDate,
  formatMoney,
} from '../utils/financeUtils';
import { CategoryIcon } from '../components/icons/CategoryIcon';

const PAGE_SIZE = 10;

export const HistoryPage: React.FC = () => {
  const { expenses, incomes, categories, settings } = useFinanceStore();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'expense' | 'income'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | PaymentMethod>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>('date_desc');
  const [page, setPage] = useState(1);

  const combined = useMemo(() => {
    const expRows = expenses.map((e) => {
      const cat = categories.find((c) => c.id === e.categoryId);
      return {
        id: `exp_${e.id}`,
        type: 'expense' as const,
        title: e.title,
        categoryOrSource: cat?.name || 'Uncategorized',
        categoryId: e.categoryId,
        color: cat?.color || '#64748b',
        icon: cat?.icon || ('Package' as const),
        paymentMethod: e.paymentMethod,
        date: e.date,
        amount: e.amount,
        notes: e.description || e.notes || '',
      };
    });

    const incRows = incomes.map((i) => ({
      id: `inc_${i.id}`,
      type: 'income' as const,
      title: i.title,
      categoryOrSource: i.source,
      categoryId: '',
      color: '#10b981',
      icon: 'Wallet' as const,
      paymentMethod: i.paymentMethod,
      date: i.date,
      amount: i.amount,
      notes: i.notes || '',
    }));

    return [...expRows, ...incRows];
  }, [expenses, incomes, categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combined
      .filter((row) => {
        if (typeFilter !== 'ALL' && row.type !== typeFilter) return false;
        if (categoryFilter !== 'ALL' && (row.type !== 'expense' || row.categoryId !== categoryFilter)) {
          return false;
        }
        if (paymentFilter !== 'ALL' && row.paymentMethod !== paymentFilter) return false;
        if (fromDate && row.date < fromDate) return false;
        if (toDate && row.date > toDate) return false;
        if (q) {
          const hit =
            row.title.toLowerCase().includes(q) ||
            row.categoryOrSource.toLowerCase().includes(q) ||
            row.notes.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_desc') return b.date.localeCompare(a.date);
        if (sortBy === 'date_asc') return a.date.localeCompare(b.date);
        if (sortBy === 'amount_desc') return b.amount - a.amount;
        return a.amount - b.amount;
      });
  }, [combined, search, typeFilter, categoryFilter, paymentFilter, fromDate, toDate, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExportCsv = () => {
    exportRowsToCsv(
      `student-money-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Type', 'Title', 'Category / Source', 'Payment Method', 'Date', 'Amount', 'Currency', 'Notes'],
      filtered.map((r) => [
        r.type === 'income' ? 'Income' : 'Expense',
        r.title,
        r.categoryOrSource,
        r.paymentMethod,
        r.date,
        r.type === 'income' ? r.amount : -r.amount,
        settings.currency,
        r.notes,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="card-surface p-5 flex items-center justify-between gap-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <History className="w-4 h-4 text-emerald-500" />
          History ({filtered.length})
        </h2>

        <button onClick={handleExportCsv} className="btn-primary py-1.5 px-3 text-xs">
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card-surface p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search..."
            className="input-base !pl-10 text-xs py-2"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as any);
            setPage(1);
          }}
          className="input-base text-xs py-2 cursor-pointer"
        >
          <option value="ALL">Expenses & Income</option>
          <option value="expense">Expenses Only</option>
          <option value="income">Income Only</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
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
          onChange={(e) => {
            setPaymentFilter(e.target.value as any);
            setPage(1);
          }}
          className="input-base text-xs py-2 cursor-pointer"
        >
          <option value="ALL">All Payment Methods</option>
          {(['UPI', 'Cash', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Other'] as PaymentMethod[]).map(
            (m) => (
              <option key={m} value={m}>
                {m}
              </option>
            )
          )}
        </select>

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="input-base text-xs py-2 px-2"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="input-base text-xs py-2 px-2"
          />
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="input-base text-xs py-2 cursor-pointer"
        >
          <option value="date_desc">Date: Newest</option>
          <option value="date_asc">Date: Oldest</option>
          <option value="amount_desc">Amount: High to Low</option>
          <option value="amount_asc">Amount: Low to High</option>
        </select>
      </div>

      {/* Table */}
      <div className="card-surface overflow-hidden">
        {pageItems.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No transactions match your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Category / Source</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {pageItems.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          row.type === 'income'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-500/12 text-rose-500'
                        }`}
                      >
                        {row.type === 'income' ? 'Income' : 'Expense'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">{row.title}</div>
                      {row.notes && <div className="text-xs text-slate-400">{row.notes}</div>}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                        style={{ backgroundColor: `${row.color}18`, color: row.color }}
                      >
                        {row.type === 'income' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : (
                          <CategoryIcon icon={row.icon} className="w-3.5 h-3.5" />
                        )}
                        {row.categoryOrSource}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">{row.paymentMethod}</td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-500">
                      {formatDisplayDate(row.date, settings.dateFormat)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-bold font-mono whitespace-nowrap ${
                        row.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {row.type === 'income' ? '+' : '-'}
                      {formatMoney(row.amount, settings.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-secondary py-1 px-2.5 text-xs"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <button
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="btn-secondary py-1 px-2.5 text-xs"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
