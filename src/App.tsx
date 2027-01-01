import React, { useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { AuthScreen } from './components/auth/AuthScreen';
import { ExpenseModal, IncomeModal } from './components/modals/TransactionModals';
import { DashboardPage } from './pages/DashboardPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { IncomePage } from './pages/IncomePage';
import { SavingsPage } from './pages/SavingsPage';
import { InsightsPage } from './pages/InsightsPage';
import { CalendarPage } from './pages/CalendarPage';
import { HistoryPage } from './pages/HistoryPage';
import { ReportsPage } from './pages/ReportsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { useFinanceStore } from './store/useFinanceStore';
import { ExpenseRecord, IncomeRecord } from './types/finance';

export const App: React.FC = () => {
  const { activeSection, isAuthenticated, initAuthSession } = useFinanceStore();

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [expenseDefaultDate, setExpenseDefaultDate] = useState<string | undefined>(undefined);

  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<IncomeRecord | null>(null);

  useEffect(() => {
    initAuthSession();
  }, [initAuthSession]);

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const openAddExpense = (dateOverride?: string) => {
    setEditingExpense(null);
    setExpenseDefaultDate(dateOverride);
    setExpenseModalOpen(true);
  };

  const openEditExpense = (exp: ExpenseRecord) => {
    setEditingExpense(exp);
    setExpenseDefaultDate(undefined);
    setExpenseModalOpen(true);
  };

  const openAddIncome = () => {
    setEditingIncome(null);
    setIncomeModalOpen(true);
  };

  const openEditIncome = (inc: IncomeRecord) => {
    setEditingIncome(inc);
    setIncomeModalOpen(true);
  };

  return (
    <AppShell onQuickAddExpense={() => openAddExpense()}>
      {activeSection === 'dashboard' && (
        <DashboardPage
          onAddExpense={() => openAddExpense()}
          onAddIncome={openAddIncome}
        />
      )}
      {activeSection === 'expenses' && (
        <ExpensesPage
          onAddExpense={() => openAddExpense()}
          onEditExpense={openEditExpense}
        />
      )}
      {activeSection === 'categories' && <CategoriesPage />}
      {activeSection === 'analytics' && <AnalyticsPage />}
      {activeSection === 'budgets' && <BudgetsPage />}
      {activeSection === 'income' && (
        <IncomePage
          onAddIncome={openAddIncome}
          onEditIncome={openEditIncome}
        />
      )}
      {activeSection === 'savings' && <SavingsPage />}
      {activeSection === 'insights' && <InsightsPage />}
      {activeSection === 'calendar' && (
        <CalendarPage
          onAddExpenseOnDate={(d) => openAddExpense(d)}
          onEditExpense={openEditExpense}
        />
      )}
      {activeSection === 'history' && <HistoryPage />}
      {activeSection === 'reports' && <ReportsPage />}
      {activeSection === 'profile' && <ProfilePage />}
      {activeSection === 'settings' && <SettingsPage />}

      <ExpenseModal
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        editingExpense={editingExpense}
        defaultDate={expenseDefaultDate}
      />

      <IncomeModal
        isOpen={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        editingIncome={editingIncome}
      />
    </AppShell>
  );
};

export default App;
