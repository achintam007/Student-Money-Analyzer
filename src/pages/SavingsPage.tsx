import React, { useMemo, useState } from 'react';
import { PiggyBank, Plus, Edit3, Trash2, X, TrendingUp } from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { SavingsGoal } from '../types/finance';
import { formatDisplayDate, formatMoney, getLocalDateKey, shiftDateKey } from '../utils/financeUtils';

export const SavingsPage: React.FC = () => {
  const { goals, addGoal, updateGoal, contributeGoal, deleteGoal, settings } =
    useFinanceStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [targetDate, setTargetDate] = useState(shiftDateKey(getLocalDateKey(), 90));
  const [note, setNote] = useState('');

  const [contribInputs, setContribInputs] = useState<Record<string, string>>({});

  const cur = settings.currency;

  const stats = useMemo(() => {
    const totalTarget = goals.reduce((a, g) => a + g.targetAmount, 0);
    const totalSaved = goals.reduce((a, g) => a + g.savedAmount, 0);
    const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
    const completedCount = goals.filter((g) => g.savedAmount >= g.targetAmount).length;
    return { totalTarget, totalSaved, overallPct, completedCount };
  }, [goals]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setTargetAmount('');
    setSavedAmount('0');
    setTargetDate(shiftDateKey(getLocalDateKey(), 90));
    setNote('');
    setModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditing(g);
    setName(g.name);
    setTargetAmount(String(g.targetAmount));
    setSavedAmount(String(g.savedAmount));
    setTargetDate(g.targetDate);
    setNote(g.note);
    setModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetAmount);
    const saved = Math.max(0, parseFloat(savedAmount) || 0);
    if (!name.trim() || !Number.isFinite(target) || target <= 0) return;

    if (editing) {
      updateGoal(editing.id, {
        name: name.trim(),
        targetAmount: target,
        savedAmount: saved,
        targetDate,
        note: note.trim(),
      });
    } else {
      addGoal({
        name: name.trim(),
        targetAmount: target,
        savedAmount: saved,
        targetDate,
        note: note.trim(),
      });
    }
    setModalOpen(false);
  };

  const handleContribute = (goalId: string) => {
    const val = parseFloat(contribInputs[goalId] || '');
    if (!Number.isFinite(val) || val <= 0) return;
    contributeGoal(goalId, val);
    setContribInputs((prev) => ({ ...prev, [goalId]: '' }));
  };

  return (
    <div className="space-y-6">
      {/* Savings Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-surface p-5">
          <div className="text-xs font-medium text-slate-400">Total Saved Across Goals</div>
          <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1.5">
            {formatMoney(stats.totalSaved, cur)}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            of {formatMoney(stats.totalTarget, cur)} target ({stats.overallPct}%)
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="text-xs font-medium text-slate-400">Goals Completed</div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
            {stats.completedCount} / {goals.length}
          </div>
          <div className="text-xs text-slate-400 mt-1">Active savings milestones</div>
        </div>

        <div className="card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-400">Remaining to Target</div>
            <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
              {formatMoney(Math.max(0, stats.totalTarget - stats.totalSaved), cur)}
            </div>
          </div>
          <button onClick={openCreate} className="btn-primary shrink-0">
            <Plus className="w-4 h-4" />
            New Goal
          </button>
        </div>
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <PiggyBank className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="text-sm text-slate-400">
            No savings goals yet. Create one for a laptop, phone, college fees, or emergency fund.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100)) : 0;
            const remaining = Math.max(0, g.targetAmount - g.savedAmount);
            const done = g.savedAmount >= g.targetAmount;

            return (
              <div key={g.id} className="card-surface p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {g.name}
                      </h3>
                      <p className="text-xs text-slate-400 font-mono">
                        Target: {formatDisplayDate(g.targetDate, settings.dateFormat)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEdit(g)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteGoal(g.id)}
                        className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {g.note && <p className="text-xs text-slate-500">{g.note}</p>}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatMoney(g.savedAmount, cur)}
                      </span>
                      <span className="text-slate-400">
                        {formatMoney(g.targetAmount, cur)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          done ? 'bg-emerald-500' : 'bg-indigo-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-[11px] font-medium text-slate-400">
                      {done
                        ? 'Goal reached!'
                        : `${formatMoney(remaining, cur)} remaining`}
                    </div>
                  </div>
                </div>

                {/* Quick Add Progress */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    type="number"
                    min="1"
                    value={contribInputs[g.id] || ''}
                    onChange={(e) =>
                      setContribInputs((prev) => ({ ...prev, [g.id]: e.target.value }))
                    }
                    placeholder={`Add ${cur}...`}
                    className="input-base py-1.5 text-xs font-mono flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => handleContribute(g.id)}
                    className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                  >
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                    Add
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md card-surface p-6 animate-fade-slide">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editing ? 'Edit Savings Goal' : 'Create Savings Goal'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveGoal} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Goal Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Buy a Laptop, Emergency Savings"
                  className="input-base"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Target Amount ({cur}) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="input-base font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Already Saved ({cur})</label>
                  <input
                    type="number"
                    min="0"
                    value={savedAmount}
                    onChange={(e) => setSavedAmount(e.target.value)}
                    className="input-base font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Target Date *</label>
                <input
                  type="date"
                  required
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="input-base"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Note (optional)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Milestone details..."
                  className="input-base"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editing ? 'Save Goal' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
