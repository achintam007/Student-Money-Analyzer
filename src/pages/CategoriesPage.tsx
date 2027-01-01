import React, { useMemo, useState } from 'react';
import { Plus, Edit3, Trash2, X, Tags } from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { CategoryIconKey, SpendingCategory } from '../types/finance';
import { computeCategoryStats, formatMoney } from '../utils/financeUtils';
import { AVAILABLE_CATEGORY_ICONS, CategoryIcon } from '../components/icons/CategoryIcon';

const COLOR_SWATCHES = [
  '#f97316',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#10b981',
  '#ef4444',
  '#f59e0b',
  '#14b8a6',
  '#64748b',
];

export const CategoriesPage: React.FC = () => {
  const { expenses, categories, addCategory, updateCategory, deleteCategory, settings } =
    useFinanceStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SpendingCategory | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<CategoryIconKey>('Coffee');
  const [color, setColor] = useState('#10b981');
  const [actionError, setActionError] = useState('');

  const stats = useMemo(
    () => computeCategoryStats(expenses, [], categories),
    [expenses, categories]
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setIcon('Coffee');
    setColor('#10b981');
    setModalOpen(true);
    setActionError('');
  };

  const openEdit = (cat: SpendingCategory) => {
    setEditing(cat);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
    setModalOpen(true);
    setActionError('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      updateCategory(editing.id, { name: name.trim(), icon, color });
    } else {
      addCategory({ name: name.trim(), icon, color });
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    const res = deleteCategory(id);
    if (!res.ok) {
      setActionError(res.error || 'Could not delete category.');
    } else {
      setActionError('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="card-surface p-5 flex items-center justify-between gap-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Tags className="w-4 h-4 text-emerald-500" />
          Categories ({categories.length})
        </h2>
        <button onClick={openCreate} className="btn-primary py-1.5 px-3 text-xs">
          <Plus className="w-3.5 h-3.5" />
          New Category
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-500 font-medium">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map(({ category, total, count, percent }) => (
          <div key={category.id} className="card-surface p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${category.color}18`, color: category.color }}
                >
                  <CategoryIcon icon={category.icon} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {category.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    {count} transaction{count === 1 ? '' : 's'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => openEdit(category)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  title="Edit category"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(category.id)}
                  className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 cursor-pointer"
                  title="Delete unused category"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-baseline justify-between pt-1">
              <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                {formatMoney(total, settings.currency)}
              </span>
              <span className="text-xs font-mono font-semibold text-slate-500">
                {percent}% of total
              </span>
            </div>

            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, percent)}%`,
                  backgroundColor: category.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md card-surface p-6 animate-fade-slide">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editing ? 'Edit Category' : 'Create Category'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Lab Equipment or Gym"
                  className="input-base"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Icon
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {AVAILABLE_CATEGORY_ICONS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setIcon(k)}
                      className={`p-2.5 rounded-xl border flex items-center justify-center cursor-pointer ${
                        icon === k
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'border-slate-200 dark:border-slate-800 text-slate-500'
                      }`}
                    >
                      <CategoryIcon icon={k} className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-7 h-7 rounded-full cursor-pointer ${
                        color === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editing ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
