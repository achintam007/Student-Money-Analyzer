import React, { useRef, useState } from 'react';
import {
  Settings as SettingsIcon,
  Download,
  Upload,
  Trash2,
  Sun,
  Moon,
  CheckCircle2,
  Bell,
} from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { CurrencyCode, DateFormatOption } from '../types/finance';
import { CURRENCY_META, exportRowsToCsv } from '../utils/financeUtils';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    expenses,
    incomes,
    categories,
    budgets,
    goals,
    updateSettings,
    clearAllData,
    importBackupJson,
  } = useFinanceStore();

  const [profileName, setProfileName] = useState(settings.profileName);
  const [profileEmail, setProfileEmail] = useState(settings.profileEmail);
  const [collegeName, setCollegeName] = useState(settings.collegeName);
  const [savedNotice, setSavedNotice] = useState(false);
  const [backupNotice, setBackupNotice] = useState('');
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      profileName: profileName.trim() || settings.profileName,
      profileEmail: profileEmail.trim(),
      collegeName: collegeName.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      `student-money-expenses-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Title', 'Amount', 'Category', 'Date', 'Payment Method', 'Description', 'Notes'],
      expenses.map((e) => [
        e.title,
        e.amount,
        categories.find((c) => c.id === e.categoryId)?.name || 'Other',
        e.date,
        e.paymentMethod,
        e.description,
        e.notes,
      ])
    );
  };

  const handleDownloadJsonBackup = () => {
    const payload = JSON.stringify(
      { expenses, incomes, categories, budgets, goals, settings, exportedAt: new Date().toISOString() },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-money-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreJson = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    const text = await f.text();
    const res = importBackupJson(text);
    setBackupNotice(res.ok ? 'Backup restored successfully!' : res.error || 'Restore failed.');
    setTimeout(() => setBackupNotice(''), 3000);
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* User Profile */}
      <section className="card-surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <SettingsIcon className="w-4 h-4 text-emerald-500" />
            User Profile
          </h2>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              Saved
            </span>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Full Name</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="input-base"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Email</label>
            <input
              type="email"
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              className="input-base"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">University / College</label>
            <input
              type="text"
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              className="input-base"
            />
          </div>
          <div className="sm:col-span-3 flex justify-end">
            <button type="submit" className="btn-primary">
              Save Profile
            </button>
          </div>
        </form>
      </section>

      {/* Currency, Theme & Date Format */}
      <section className="card-surface p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Currency, Theme & Formatting
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Currency</label>
            <select
              value={settings.currency}
              onChange={(e) => updateSettings({ currency: e.target.value as CurrencyCode })}
              className="input-base cursor-pointer"
            >
              {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
                <option key={c} value={c}>
                  {CURRENCY_META[c].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Date Format</label>
            <select
              value={settings.dateFormat}
              onChange={(e) => updateSettings({ dateFormat: e.target.value as DateFormatOption })}
              className="input-base cursor-pointer"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Theme Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  settings.theme === 'light'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Budget & Notification Preferences */}
      <section className="card-surface p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-500" />
          Budget & Alert Thresholds
        </h3>

        <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.budgetAlertsEnabled}
            onChange={(e) => updateSettings({ budgetAlertsEnabled: e.target.checked })}
            className="w-4 h-4 accent-emerald-600"
          />
          Enable budget warning alerts across Dashboard & Budgets
        </label>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
          {(
            [
              { key: 'alertAt50', label: '50% Used' },
              { key: 'alertAt75', label: '75% Used' },
              { key: 'alertAt90', label: '90% Used' },
              { key: 'alertAt100', label: '100% Exceeded' },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
                className="w-4 h-4 accent-emerald-600"
              />
              <span className="font-semibold text-slate-700 dark:text-slate-200">{item.label}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Data Export, Backup & Reset */}
      <section className="card-surface p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Data Export, Backup & Reset
        </h3>

        <div className="flex flex-wrap gap-3">
          <button onClick={handleExportCsv} className="btn-secondary">
            <Download className="w-4 h-4" />
            Export Expenses CSV
          </button>
          <button onClick={handleDownloadJsonBackup} className="btn-secondary">
            <Download className="w-4 h-4 text-emerald-500" />
            Download Full JSON Backup
          </button>
          <button onClick={() => restoreInputRef.current?.click()} className="btn-secondary">
            <Upload className="w-4 h-4 text-indigo-500" />
            Restore JSON Backup
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => handleRestoreJson(e.target.files)}
          />
        </div>

        {backupNotice && (
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {backupNotice}
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={clearAllData}
            className="btn-secondary text-rose-500 hover:bg-rose-500/10"
          >
            <Trash2 className="w-4 h-4" />
            Reset All Data
          </button>
        </div>
      </section>
    </div>
  );
};
