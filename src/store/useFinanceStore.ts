import { create } from 'zustand';
import {
  BudgetSettings,
  ExpenseRecord,
  IncomeRecord,
  NavSection,
  SavingsGoal,
  SpendingCategory,
  UserSettings,
} from '../types/finance';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  clearUserFinanceDataSupabase,
  deleteAvatarSupabase,
  deleteCategorySupabase,
  deleteExpenseSupabase,
  deleteGoalSupabase,
  deleteIncomeSupabase,
  loadFinanceWorkspaceSupabase,
  saveBudgetsSupabase,
  saveProfileSettingsSupabase,
  uploadAvatarSupabase,
  upsertCategorySupabase,
  upsertExpenseSupabase,
  upsertGoalSupabase,
  upsertIncomeSupabase,
} from '../lib/supabaseFinance';

const STORAGE_KEY = 'student_money_analyzer_v3';
const LOCAL_AUTH_KEY = 'student_money_local_accounts_v1';
const LOCAL_SESSION_KEY = 'student_money_local_session_v1';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export const DEFAULT_CATEGORIES: SpendingCategory[] = [
  { id: 'cat_food', name: 'Food & Beverages', icon: 'Utensils', color: '#f97316', isDefault: true },
  { id: 'cat_transport', name: 'Transportation', icon: 'Bus', color: '#3b82f6', isDefault: true },
  { id: 'cat_education', name: 'Education & Books', icon: 'BookOpen', color: '#6366f1', isDefault: true },
  { id: 'cat_stationery', name: 'Stationery', icon: 'PenTool', color: '#8b5cf6', isDefault: true },
  { id: 'cat_shopping', name: 'Shopping', icon: 'ShoppingBag', color: '#ec4899', isDefault: true },
  { id: 'cat_entertainment', name: 'Entertainment', icon: 'Film', color: '#a855f7', isDefault: true },
  { id: 'cat_internet', name: 'Mobile Recharge & Internet', icon: 'Wifi', color: '#06b6d4', isDefault: true },
  { id: 'cat_hostel', name: 'Hostel & Accommodation', icon: 'Home', color: '#0ea5e9', isDefault: true },
  { id: 'cat_health', name: 'Health & Medical', icon: 'HeartPulse', color: '#ef4444', isDefault: true },
  { id: 'cat_personal', name: 'Personal Care', icon: 'Sparkles', color: '#14b8a6', isDefault: true },
  { id: 'cat_travel', name: 'Travel', icon: 'Plane', color: '#10b981', isDefault: true },
  { id: 'cat_subscriptions', name: 'Subscriptions', icon: 'Repeat', color: '#f59e0b', isDefault: true },
  { id: 'cat_misc', name: 'Miscellaneous', icon: 'Package', color: '#64748b', isDefault: true },
];

function createDefaultSettings(): UserSettings {
  return {
    profileName: 'Student',
    profileEmail: '',
    collegeName: '',
    avatarUrl: '',
    currency: 'INR',
    dateFormat: 'DD/MM/YYYY',
    theme: 'light',
    budgetAlertsEnabled: true,
    alertAt50: true,
    alertAt75: true,
    alertAt90: true,
    alertAt100: true,
  };
}

function createEmptyBudgets(): BudgetSettings {
  return {
    daily: 0,
    weekly: 0,
    monthly: 0,
    yearly: 0,
    categoryBudgets: {},
  };
}

interface PersistedFinanceData {
  expenses: ExpenseRecord[];
  incomes: IncomeRecord[];
  categories: SpendingCategory[];
  budgets: BudgetSettings;
  goals: SavingsGoal[];
  settings: UserSettings;
}

interface LocalAccountRecord {
  id: string;
  email: string;
  password: string;
  name: string;
}

function loadLocalAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_KEY);
    return raw ? (JSON.parse(raw) as LocalAccountRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalAccounts(list: LocalAccountRecord[]) {
  try {
    localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(list));
  } catch {}
}

function storageKeyFor(userId?: string | null): string {
  return userId ? `${STORAGE_KEY}_${userId}` : STORAGE_KEY;
}

function applyThemeToDom(theme: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') root.classList.add('dark');
  else root.classList.remove('dark');
}

function loadLocalWorkspace(userId?: string | null): PersistedFinanceData {
  try {
    const raw = localStorage.getItem(storageKeyFor(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedFinanceData>;
      if (parsed && Array.isArray(parsed.expenses) && Array.isArray(parsed.categories)) {
        const settings = { ...createDefaultSettings(), ...(parsed.settings || {}) };
        applyThemeToDom(settings.theme);
        return {
          expenses: parsed.expenses,
          incomes: Array.isArray(parsed.incomes) ? parsed.incomes : [],
          categories: parsed.categories.length > 0 ? parsed.categories : DEFAULT_CATEGORIES,
          budgets: { ...createEmptyBudgets(), ...(parsed.budgets || {}) },
          goals: Array.isArray(parsed.goals) ? parsed.goals : [],
          settings,
        };
      }
    }
  } catch {}
  const defaults: PersistedFinanceData = {
    expenses: [],
    incomes: [],
    categories: DEFAULT_CATEGORIES,
    budgets: createEmptyBudgets(),
    goals: [],
    settings: createDefaultSettings(),
  };
  applyThemeToDom(defaults.settings.theme);
  return defaults;
}

function saveToStorage(state: PersistedFinanceData, userId?: string | null) {
  try {
    localStorage.setItem(storageKeyFor(userId), JSON.stringify(state));
  } catch {}
}

export interface FinanceStoreState extends PersistedFinanceData {
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;

  // Authentication
  isAuthenticated: boolean;
  authUserId: string | null;
  authMode: 'supabase' | 'local';
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  initAuthSession: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (email: string, password: string, fullName: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  uploadProfileAvatar: (file: File) => Promise<string>;
  removeProfileAvatar: () => Promise<void>;
  changeCredentials: (input: {
    currentPassword: string;
    newEmail?: string;
    newPassword?: string;
  }) => Promise<{ ok: boolean; error?: string }>;

  // Expenses
  addExpense: (input: Omit<ExpenseRecord, 'id' | 'createdAt'>) => void;
  updateExpense: (id: string, patch: Partial<ExpenseRecord>) => void;
  deleteExpense: (id: string) => void;

  // Income
  addIncome: (input: Omit<IncomeRecord, 'id' | 'createdAt'>) => void;
  updateIncome: (id: string, patch: Partial<IncomeRecord>) => void;
  deleteIncome: (id: string) => void;

  // Categories
  addCategory: (input: Omit<SpendingCategory, 'id' | 'isDefault'>) => void;
  updateCategory: (id: string, patch: Partial<SpendingCategory>) => void;
  deleteCategory: (id: string) => { ok: boolean; error?: string };

  // Budgets
  updateBudgets: (patch: Partial<BudgetSettings>) => void;
  setCategoryBudget: (categoryId: string, amount: number) => void;
  deleteCategoryBudget: (categoryId: string) => void;

  // Savings Goals
  addGoal: (input: Omit<SavingsGoal, 'id' | 'createdAt'>) => void;
  updateGoal: (id: string, patch: Partial<SavingsGoal>) => void;
  contributeGoal: (id: string, amount: number) => void;
  deleteGoal: (id: string) => void;

  // Settings & Data Management
  updateSettings: (patch: Partial<UserSettings>) => void;
  toggleTheme: () => void;
  clearAllData: () => void;
  importBackupJson: (rawJson: string) => { ok: boolean; error?: string };
}

const initialLocalSessionUserId = (() => {
  if (isSupabaseConfigured) return null;
  try {
    return localStorage.getItem(LOCAL_SESSION_KEY);
  } catch {
    return null;
  }
})();

const initial = loadLocalWorkspace(initialLocalSessionUserId);

function persistSlice(s: FinanceStoreState): PersistedFinanceData {
  return {
    expenses: s.expenses,
    incomes: s.incomes,
    categories: s.categories,
    budgets: s.budgets,
    goals: s.goals,
    settings: s.settings,
  };
}

export const useFinanceStore = create<FinanceStoreState>((set, get) => ({
  ...initial,
  activeSection: 'dashboard',
  setActiveSection: (activeSection) => set({ activeSection }),

  isAuthenticated: Boolean(!isSupabaseConfigured && initialLocalSessionUserId),
  authUserId: !isSupabaseConfigured ? initialLocalSessionUserId : null,
  authMode: isSupabaseConfigured ? 'supabase' : 'local',
  authLoading: false,
  authError: null,
  clearAuthError: () => set({ authError: null }),

  initAuthSession: async () => {
    if (supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        const user = data.session?.user;
        if (!user) {
          set({ isAuthenticated: false, authUserId: null, authMode: 'supabase' });
          return;
        }
        const loaded = await loadFinanceWorkspaceSupabase(
          user.id,
          user.email || '',
          String(user.user_metadata?.full_name || 'Student'),
          DEFAULT_CATEGORIES,
          createDefaultSettings()
        );
        if (loaded) {
          applyThemeToDom(loaded.settings.theme);
          set({
            ...loaded,
            isAuthenticated: true,
            authUserId: user.id,
            authMode: 'supabase',
            authError: null,
          });
        }
      } catch (e) {
        console.error('Supabase session init error:', e);
      }
      return;
    }

    // Local fallback when Supabase env vars are not set yet
    try {
      const uid = localStorage.getItem(LOCAL_SESSION_KEY);
      if (uid) {
        const accounts = loadLocalAccounts();
        const acc = accounts.find((a) => a.id === uid);
        if (acc) {
          const w = loadLocalWorkspace(uid);
          const mergedSettings = {
            ...w.settings,
            profileName: w.settings.profileName === 'Student' ? acc.name : w.settings.profileName,
            profileEmail: acc.email,
          };
          set({
            ...w,
            settings: mergedSettings,
            isAuthenticated: true,
            authUserId: uid,
            authMode: 'local',
          });
        } else {
          localStorage.removeItem(LOCAL_SESSION_KEY);
          set({ isAuthenticated: false, authUserId: null });
        }
      }
    } catch {}
  },

  signInWithEmail: async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      set({ authError: 'Enter a valid email address.' });
      return false;
    }
    if (password.length < 4) {
      set({ authError: 'Password must be at least 4 characters.' });
      return false;
    }

    if (supabase) {
      set({ authLoading: true, authError: null });
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        set({ authLoading: false, authError: error.message });
        return false;
      }
      if (data.user) {
        await get().initAuthSession();
      }
      set({ authLoading: false, activeSection: 'dashboard' });
      return true;
    }

    // Strict local password verification
    const accounts = loadLocalAccounts();
    const match = accounts.find((a) => a.email === cleanEmail);
    if (!match || match.password !== password) {
      set({ authError: 'Invalid email or password.' });
      return false;
    }
    try {
      localStorage.setItem(LOCAL_SESSION_KEY, match.id);
    } catch {}
    const w = loadLocalWorkspace(match.id);
    const mergedSettings = {
      ...w.settings,
      profileName: w.settings.profileName === 'Student' ? match.name : w.settings.profileName,
      profileEmail: match.email,
    };
    set({
      ...w,
      settings: mergedSettings,
      isAuthenticated: true,
      authUserId: match.id,
      authMode: 'local',
      authError: null,
      activeSection: 'dashboard',
    });
    return true;
  },

  signUpWithEmail: async (email, password, fullName) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName =
      fullName.trim() ||
      cleanEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    if (!cleanEmail || !cleanEmail.includes('@')) {
      set({ authError: 'Enter a valid email address.' });
      return false;
    }
    if (password.length < 6) {
      set({ authError: 'Password must be at least 6 characters.' });
      return false;
    }

    if (supabase) {
      set({ authLoading: true, authError: null });
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { full_name: cleanName } },
      });
      if (error) {
        set({ authLoading: false, authError: error.message });
        return false;
      }
      if (!data.session) {
        set({
          authLoading: false,
          authError: 'Account created! Check your email inbox to confirm before signing in.',
        });
        return false;
      }
      await get().initAuthSession();
      set({ authLoading: false, activeSection: 'dashboard' });
      return true;
    }

    const accounts = loadLocalAccounts();
    if (accounts.some((a) => a.email === cleanEmail)) {
      set({ authError: 'An account with this email already exists.' });
      return false;
    }
    const newAcc: LocalAccountRecord = {
      id: makeId('usr'),
      email: cleanEmail,
      password,
      name: cleanName,
    };
    saveLocalAccounts([...accounts, newAcc]);
    try {
      localStorage.setItem(LOCAL_SESSION_KEY, newAcc.id);
    } catch {}
    const freshSettings: UserSettings = {
      ...createDefaultSettings(),
      profileName: cleanName,
      profileEmail: cleanEmail,
      theme: get().settings.theme,
    };
    const emptyState: PersistedFinanceData = {
      expenses: [],
      incomes: [],
      categories: DEFAULT_CATEGORIES,
      budgets: createEmptyBudgets(),
      goals: [],
      settings: freshSettings,
    };
    saveToStorage(emptyState, newAcc.id);
    set({
      ...emptyState,
      isAuthenticated: true,
      authUserId: newAcc.id,
      authMode: 'local',
      authError: null,
      activeSection: 'dashboard',
    });
    return true;
  },

  signOutUser: async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    try {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    } catch {}
    set({
      isAuthenticated: false,
      authUserId: null,
      authError: null,
      activeSection: 'dashboard',
    });
  },

  uploadProfileAvatar: async (file) => {
    const uid = get().authUserId;
    const prevUrl = get().settings.avatarUrl;

    if (supabase && uid) {
      const publicUrl = await uploadAvatarSupabase(uid, file, prevUrl);
      get().updateSettings({ avatarUrl: publicUrl });
      return publicUrl;
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
    get().updateSettings({ avatarUrl: dataUrl });
    return dataUrl;
  },

  removeProfileAvatar: async () => {
    const prevUrl = get().settings.avatarUrl;
    if (supabase && prevUrl) {
      await deleteAvatarSupabase(prevUrl);
    }
    get().updateSettings({ avatarUrl: '' });
  },

  changeCredentials: async ({ currentPassword, newEmail, newPassword }) => {
    const cleanNewEmail = newEmail?.trim().toLowerCase();
    if (cleanNewEmail && !cleanNewEmail.includes('@')) {
      return { ok: false, error: 'Enter a valid email address.' };
    }
    if (newPassword && newPassword.length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters.' };
    }

    if (supabase) {
      const currentEmail = get().settings.profileEmail;
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: currentEmail,
        password: currentPassword,
      });
      if (verifyErr) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
      const payload: { email?: string; password?: string } = {};
      if (cleanNewEmail && cleanNewEmail !== currentEmail) payload.email = cleanNewEmail;
      if (newPassword) payload.password = newPassword;
      if (Object.keys(payload).length === 0) return { ok: true };

      const { error } = await supabase.auth.updateUser(payload);
      if (error) return { ok: false, error: error.message };
      if (payload.email) {
        get().updateSettings({ profileEmail: payload.email });
      }
      return { ok: true };
    }

    const uid = get().authUserId;
    const accounts = loadLocalAccounts();
    const acc = accounts.find((a) => a.id === uid);
    if (!acc || acc.password !== currentPassword) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    if (cleanNewEmail && cleanNewEmail !== acc.email && accounts.some((a) => a.email === cleanNewEmail)) {
      return { ok: false, error: 'That email is already registered.' };
    }
    const updatedAccounts = accounts.map((a) =>
      a.id === uid
        ? {
            ...a,
            email: cleanNewEmail || a.email,
            password: newPassword || a.password,
          }
        : a
    );
    saveLocalAccounts(updatedAccounts);
    if (cleanNewEmail) {
      get().updateSettings({ profileEmail: cleanNewEmail });
    }
    return { ok: true };
  },

  addExpense: (input) => {
    const newExp: ExpenseRecord = {
      ...input,
      id: makeId('exp'),
      createdAt: new Date().toISOString(),
    };
    set((s) => {
      const next = { ...s, expenses: [newExp, ...s.expenses] };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        upsertExpenseSupabase(s.authUserId, newExp).catch(() => {});
      }
      return next;
    });
  },

  updateExpense: (id, patch) => {
    set((s) => {
      let updated: ExpenseRecord | undefined;
      const next = {
        ...s,
        expenses: s.expenses.map((e) => {
          if (e.id !== id) return e;
          updated = { ...e, ...patch };
          return updated;
        }),
      };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId && updated) {
        upsertExpenseSupabase(s.authUserId, updated).catch(() => {});
      }
      return next;
    });
  },

  deleteExpense: (id) => {
    set((s) => {
      const next = {
        ...s,
        expenses: s.expenses.filter((e) => e.id !== id),
      };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        deleteExpenseSupabase(s.authUserId, id).catch(() => {});
      }
      return next;
    });
  },

  addIncome: (input) => {
    const newInc: IncomeRecord = {
      ...input,
      id: makeId('inc'),
      createdAt: new Date().toISOString(),
    };
    set((s) => {
      const next = { ...s, incomes: [newInc, ...s.incomes] };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        upsertIncomeSupabase(s.authUserId, newInc).catch(() => {});
      }
      return next;
    });
  },

  updateIncome: (id, patch) => {
    set((s) => {
      let updated: IncomeRecord | undefined;
      const next = {
        ...s,
        incomes: s.incomes.map((i) => {
          if (i.id !== id) return i;
          updated = { ...i, ...patch };
          return updated;
        }),
      };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId && updated) {
        upsertIncomeSupabase(s.authUserId, updated).catch(() => {});
      }
      return next;
    });
  },

  deleteIncome: (id) => {
    set((s) => {
      const next = {
        ...s,
        incomes: s.incomes.filter((i) => i.id !== id),
      };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        deleteIncomeSupabase(s.authUserId, id).catch(() => {});
      }
      return next;
    });
  },

  addCategory: (input) => {
    const cat: SpendingCategory = {
      ...input,
      id: makeId('cat'),
      isDefault: false,
    };
    set((s) => {
      const next = { ...s, categories: [...s.categories, cat] };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        upsertCategorySupabase(s.authUserId, cat).catch(() => {});
      }
      return next;
    });
  },

  updateCategory: (id, patch) => {
    set((s) => {
      let updated: SpendingCategory | undefined;
      const next = {
        ...s,
        categories: s.categories.map((c) => {
          if (c.id !== id) return c;
          updated = { ...c, ...patch };
          return updated;
        }),
      };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId && updated) {
        upsertCategorySupabase(s.authUserId, updated).catch(() => {});
      }
      return next;
    });
  },

  deleteCategory: (id) => {
    const state = get();
    const usedCount = state.expenses.filter((e) => e.categoryId === id).length;
    if (usedCount > 0) {
      return {
        ok: false,
        error: `Cannot delete: ${usedCount} expense${usedCount === 1 ? '' : 's'} use this category.`,
      };
    }
    set((s) => {
      const nextCatBudgets = { ...s.budgets.categoryBudgets };
      delete nextCatBudgets[id];
      const nextBudgets = { ...s.budgets, categoryBudgets: nextCatBudgets };
      const next = {
        ...s,
        categories: s.categories.filter((c) => c.id !== id),
        budgets: nextBudgets,
      };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        deleteCategorySupabase(s.authUserId, id).catch(() => {});
        saveBudgetsSupabase(s.authUserId, nextBudgets).catch(() => {});
      }
      return next;
    });
    return { ok: true };
  },

  updateBudgets: (patch) => {
    set((s) => {
      const nextBudgets = { ...s.budgets, ...patch };
      const next = { ...s, budgets: nextBudgets };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        saveBudgetsSupabase(s.authUserId, nextBudgets).catch(() => {});
      }
      return next;
    });
  },

  setCategoryBudget: (categoryId, amount) => {
    set((s) => {
      const nextMap = { ...s.budgets.categoryBudgets };
      if (amount <= 0) delete nextMap[categoryId];
      else nextMap[categoryId] = amount;
      const nextBudgets = { ...s.budgets, categoryBudgets: nextMap };
      const next = { ...s, budgets: nextBudgets };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        saveBudgetsSupabase(s.authUserId, nextBudgets).catch(() => {});
      }
      return next;
    });
  },

  deleteCategoryBudget: (categoryId) => {
    set((s) => {
      const nextMap = { ...s.budgets.categoryBudgets };
      delete nextMap[categoryId];
      const nextBudgets = { ...s.budgets, categoryBudgets: nextMap };
      const next = { ...s, budgets: nextBudgets };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        saveBudgetsSupabase(s.authUserId, nextBudgets).catch(() => {});
      }
      return next;
    });
  },

  addGoal: (input) => {
    const goal: SavingsGoal = {
      ...input,
      id: makeId('goal'),
      createdAt: new Date().toISOString(),
    };
    set((s) => {
      const next = { ...s, goals: [goal, ...s.goals] };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        upsertGoalSupabase(s.authUserId, goal).catch(() => {});
      }
      return next;
    });
  },

  updateGoal: (id, patch) => {
    set((s) => {
      let updated: SavingsGoal | undefined;
      const next = {
        ...s,
        goals: s.goals.map((g) => {
          if (g.id !== id) return g;
          updated = { ...g, ...patch };
          return updated;
        }),
      };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId && updated) {
        upsertGoalSupabase(s.authUserId, updated).catch(() => {});
      }
      return next;
    });
  },

  contributeGoal: (id, amount) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    set((s) => {
      let updated: SavingsGoal | undefined;
      const next = {
        ...s,
        goals: s.goals.map((g) => {
          if (g.id !== id) return g;
          updated = { ...g, savedAmount: Math.max(0, g.savedAmount + amount) };
          return updated;
        }),
      };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId && updated) {
        upsertGoalSupabase(s.authUserId, updated).catch(() => {});
      }
      return next;
    });
  },

  deleteGoal: (id) => {
    set((s) => {
      const next = { ...s, goals: s.goals.filter((g) => g.id !== id) };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        deleteGoalSupabase(s.authUserId, id).catch(() => {});
      }
      return next;
    });
  },

  updateSettings: (patch) => {
    set((s) => {
      const nextSettings = { ...s.settings, ...patch };
      if (patch.theme) applyThemeToDom(patch.theme);
      const next = { ...s, settings: nextSettings };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        saveProfileSettingsSupabase(s.authUserId, nextSettings).catch(() => {});
      }
      return next;
    });
  },

  toggleTheme: () => {
    const nextTheme = get().settings.theme === 'dark' ? 'light' : 'dark';
    get().updateSettings({ theme: nextTheme });
  },

  clearAllData: () => {
    set((s) => {
      const next = {
        ...s,
        expenses: [],
        incomes: [],
        budgets: createEmptyBudgets(),
        goals: [],
      };
      saveToStorage(persistSlice(next), s.authUserId);
      if (supabase && s.authUserId) {
        clearUserFinanceDataSupabase(s.authUserId).catch(() => {});
      }
      return next;
    });
  },

  importBackupJson: (rawJson) => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<PersistedFinanceData>;
      if (!parsed || !Array.isArray(parsed.expenses) || !Array.isArray(parsed.incomes)) {
        return { ok: false, error: 'Invalid backup file format.' };
      }
      set((s) => {
        const nextSettings = { ...s.settings, ...(parsed.settings || {}) };
        applyThemeToDom(nextSettings.theme);
        const next = {
          ...s,
          expenses: parsed.expenses!,
          incomes: parsed.incomes!,
          categories:
            Array.isArray(parsed.categories) && parsed.categories.length > 0
              ? parsed.categories
              : s.categories,
          budgets: parsed.budgets ? { ...s.budgets, ...parsed.budgets } : s.budgets,
          goals: Array.isArray(parsed.goals) ? parsed.goals : s.goals,
          settings: nextSettings,
        };
        saveToStorage(persistSlice(next), s.authUserId);
        return next;
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup.' };
    }
  },
}));
