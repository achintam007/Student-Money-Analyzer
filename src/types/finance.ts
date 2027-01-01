export type NavSection =
  | 'dashboard'
  | 'expenses'
  | 'categories'
  | 'analytics'
  | 'budgets'
  | 'income'
  | 'savings'
  | 'insights'
  | 'calendar'
  | 'history'
  | 'reports'
  | 'profile'
  | 'settings';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';
export type DateFormatOption = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer'
  | 'Other';

export type IncomeSource =
  | 'Pocket Money'
  | 'Scholarship'
  | 'Part-Time Job'
  | 'Freelancing'
  | 'Family Allowance'
  | 'Gifts'
  | 'Other Income';

export type TimeFilterPreset =
  | 'today'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'this_year'
  | 'last_year'
  | 'custom';

export type CategoryIconKey =
  | 'Utensils'
  | 'Bus'
  | 'BookOpen'
  | 'PenTool'
  | 'ShoppingBag'
  | 'Film'
  | 'Wifi'
  | 'Home'
  | 'HeartPulse'
  | 'Sparkles'
  | 'Plane'
  | 'Repeat'
  | 'Package'
  | 'Coffee'
  | 'Laptop'
  | 'Music'
  | 'Dumbbell'
  | 'Wallet';

export interface SpendingCategory {
  id: string;
  name: string;
  icon: CategoryIconKey;
  color: string;
  isDefault?: boolean;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  description: string;
  notes: string;
  createdAt: string;
}

export interface IncomeRecord {
  id: string;
  title: string;
  amount: number;
  source: IncomeSource;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes: string;
  createdAt: string;
}

export interface BudgetSettings {
  daily: number;
  weekly: number;
  monthly: number;
  yearly: number;
  categoryBudgets: Record<string, number>;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string; // YYYY-MM-DD
  note: string;
  createdAt: string;
}

export interface UserSettings {
  profileName: string;
  profileEmail: string;
  collegeName: string;
  avatarUrl: string;
  currency: CurrencyCode;
  dateFormat: DateFormatOption;
  theme: 'light' | 'dark';
  budgetAlertsEnabled: boolean;
  alertAt50: boolean;
  alertAt75: boolean;
  alertAt90: boolean;
  alertAt100: boolean;
}

export interface BudgetAlertItem {
  id: string;
  scope: string;
  label: string;
  budget: number;
  spent: number;
  percent: number;
  level: 'ok' | '50' | '75' | '90' | '100';
  message: string;
}

export interface SmartInsight {
  id: string;
  title: string;
  detail: string;
  tone: 'info' | 'positive' | 'warning' | 'danger';
  metric?: string;
}
