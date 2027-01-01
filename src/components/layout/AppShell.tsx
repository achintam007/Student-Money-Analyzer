import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Receipt,
  Tags,
  BarChart3,
  Target,
  Wallet,
  PiggyBank,
  Sparkles,
  Calendar,
  History,
  FileSpreadsheet,
  User,
  LogOut,
  Settings,
  Sun,
  Moon,
  Plus,
  Bell,
  Menu,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { NavSection } from '../../types/finance';
import { evaluateBudgetAlerts, formatMoney } from '../../utils/financeUtils';

interface AppShellProps {
  children: React.ReactNode;
  onQuickAddExpense: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'budgets', label: 'Budgets', icon: Target },
  { id: 'income', label: 'Income', icon: Wallet },
  { id: 'savings', label: 'Savings Goals', icon: PiggyBank },
  { id: 'insights', label: 'Smart Insights', icon: Sparkles },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'history', label: 'History', icon: History },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({ children, onQuickAddExpense }) => {
  const {
    activeSection,
    setActiveSection,
    expenses,
    incomes,
    categories,
    budgets,
    settings,
    toggleTheme,
    signOutUser,
  } = useFinanceStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalSpentAll = useMemo(
    () => expenses.reduce((acc, e) => acc + e.amount, 0),
    [expenses]
  );
  const totalReceivedAll = useMemo(
    () => incomes.reduce((acc, i) => acc + i.amount, 0),
    [incomes]
  );
  const currentBalance = totalReceivedAll - totalSpentAll;

  const warningAlertsCount = useMemo(() => {
    if (!settings.budgetAlertsEnabled) return 0;
    return evaluateBudgetAlerts(expenses, budgets, categories, settings).filter(
      (a) => a.level !== 'ok'
    ).length;
  }, [expenses, budgets, categories, settings]);

  const selectNav = (id: NavSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between py-5 px-3">
      <div className="space-y-5 overflow-y-auto pr-0.5">
        <div className="flex items-center gap-2.5 px-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Wallet className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white leading-tight truncate">
              Student Money
            </div>
            <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              Analyzer
            </div>
          </div>
        </div>

        <nav className="space-y-0.5" aria-label="Main Sidebar">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const badge =
              item.id === 'budgets' && warningAlertsCount > 0 ? warningAlertsCount : null;

            return (
              <button
                key={item.id}
                onClick={() => selectNav(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 px-1 flex items-center gap-1">
        <button
          type="button"
          onClick={() => selectNav('profile')}
          className="flex-1 min-w-0 flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
        >
          {settings.avatarUrl ? (
            <img
              src={settings.avatarUrl}
              alt={settings.profileName}
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
              {(settings.profileName || 'S')[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
              {settings.profileName}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {settings.profileEmail || settings.currency}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => signOutUser()}
          className="p-2 rounded-xl hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
          title="Sign Out"
          aria-label="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  const activeTitle = NAV_ITEMS.find((n) => n.id === activeSection)?.label || 'Dashboard';

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-68 max-w-[82vw] bg-white dark:bg-slate-900 h-full shadow-2xl z-10 border-r border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-3 p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Close Menu"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 px-3 sm:px-6 lg:px-8 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              aria-label="Open Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {activeTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Balance:</span>
              <span
                className={`font-mono font-bold ${
                  currentBalance >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-500'
                }`}
              >
                {formatMoney(currentBalance, settings.currency)}
              </span>
            </div>

            {warningAlertsCount > 0 && (
              <button
                onClick={() => setActiveSection('budgets')}
                className="relative p-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 cursor-pointer"
                title={`${warningAlertsCount} budget warning(s)`}
                aria-label="Budget Warnings"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {warningAlertsCount}
                </span>
              </button>
            )}

            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              aria-label="Toggle Theme"
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button onClick={onQuickAddExpense} className="btn-primary py-1.5 px-3 text-xs sm:text-sm">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Expense</span>
            </button>

            <button
              type="button"
              onClick={() => selectNav('profile')}
              className="p-1 rounded-full border border-slate-200 dark:border-slate-700 hover:border-emerald-500 cursor-pointer shrink-0"
              title="Profile"
              aria-label="Profile"
            >
              {settings.avatarUrl ? (
                <img
                  src={settings.avatarUrl}
                  alt={settings.profileName}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                  {(settings.profileName || 'S')[0].toUpperCase()}
                </div>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 pb-20 lg:pb-8 max-w-7xl w-full mx-auto animate-fade-slide print-only-full">
          {children}
        </main>

        {/* Mobile Bottom Nav */}
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 px-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center no-print"
          aria-label="Mobile Bottom Navigation"
        >
          {(
            [
              { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
              { id: 'expenses', label: 'Expenses', icon: Receipt },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'budgets', label: 'Budgets', icon: Target },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => selectNav(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 cursor-pointer ${
                  active ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] leading-none">{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-1 py-1.5 text-slate-400 cursor-pointer"
          >
            <Menu className="w-4 h-4" />
            <span className="text-[10px] leading-none">More</span>
          </button>
        </nav>
      </div>
    </div>
  );
};
