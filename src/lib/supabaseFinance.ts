import { supabase } from './supabase';
import {
  BudgetSettings,
  ExpenseRecord,
  IncomeRecord,
  SavingsGoal,
  SpendingCategory,
  UserSettings,
} from '../types/finance';

const AVATAR_BUCKETS = ['sma-avatars', 'study-files'];

function makeFileId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function extractBucketAndPath(url?: string): { bucket: string; path: string } | null {
  if (!url) return null;
  for (const bucket of AVATAR_BUCKETS) {
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = url.indexOf(marker);
    if (idx !== -1) {
      return {
        bucket,
        path: decodeURIComponent(url.slice(idx + marker.length).split('?')[0]),
      };
    }
  }
  return null;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = rawUrl;
    });
    const maxDim = 256;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', 0.85);
    }
  } catch {}
  return rawUrl;
}

export async function loadFinanceWorkspaceSupabase(
  userId: string,
  email: string,
  fallbackName: string,
  defaultCategories: SpendingCategory[],
  defaultSettings: UserSettings
) {
  if (!supabase) return null;

  // Ensure profile exists for newly signed-up user
  const { data: existingProf } = await supabase
    .from('sma_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  let prof = existingProf;
  if (!prof) {
    const inserted = {
      id: userId,
      full_name: fallbackName || 'Student',
      email: email || '',
      college_name: '',
      avatar_url: '',
      currency: defaultSettings.currency,
      date_format: defaultSettings.dateFormat,
      theme: defaultSettings.theme,
      budget_alerts_enabled: true,
      alert_at_50: true,
      alert_at_75: true,
      alert_at_90: true,
      alert_at_100: true,
    };
    await supabase.from('sma_profiles').upsert(inserted);
    prof = inserted;
  }

  const [catsRes, expRes, incRes, budRes, goalRes] = await Promise.all([
    supabase.from('sma_categories').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('sma_expenses').select('*').eq('user_id', userId).order('date', { ascending: false }),
    supabase.from('sma_incomes').select('*').eq('user_id', userId).order('date', { ascending: false }),
    supabase.from('sma_budgets').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('sma_goals').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);

  let categories: SpendingCategory[] = (catsRes.data || []).map((c: any) => ({
    id: String(c.id),
    name: String(c.name),
    icon: c.icon || 'Package',
    color: c.color || '#64748b',
    isDefault: Boolean(c.is_default),
  }));

  if (categories.length === 0) {
    categories = defaultCategories;
    await supabase.from('sma_categories').upsert(
      defaultCategories.map((c) => ({
        id: c.id,
        user_id: userId,
        name: c.name,
        icon: c.icon,
        color: c.color,
        is_default: Boolean(c.isDefault),
      }))
    );
  }

  const expenses: ExpenseRecord[] = (expRes.data || []).map((e: any) => ({
    id: String(e.id),
    title: String(e.title),
    amount: Number(e.amount || 0),
    categoryId: String(e.category_id),
    date: String(e.date),
    paymentMethod: e.payment_method || 'UPI',
    description: String(e.description || ''),
    notes: String(e.notes || ''),
    createdAt: e.created_at || new Date().toISOString(),
  }));

  const incomes: IncomeRecord[] = (incRes.data || []).map((i: any) => ({
    id: String(i.id),
    title: String(i.title),
    amount: Number(i.amount || 0),
    source: i.source || 'Pocket Money',
    date: String(i.date),
    paymentMethod: i.payment_method || 'Bank Transfer',
    notes: String(i.notes || ''),
    createdAt: i.created_at || new Date().toISOString(),
  }));

  const budgets: BudgetSettings = budRes.data
    ? {
        daily: Number(budRes.data.daily || 0),
        weekly: Number(budRes.data.weekly || 0),
        monthly: Number(budRes.data.monthly || 0),
        yearly: Number(budRes.data.yearly || 0),
        categoryBudgets: (budRes.data.category_budgets as Record<string, number>) || {},
      }
    : { daily: 0, weekly: 0, monthly: 0, yearly: 0, categoryBudgets: {} };

  const goals: SavingsGoal[] = (goalRes.data || []).map((g: any) => ({
    id: String(g.id),
    name: String(g.name),
    targetAmount: Number(g.target_amount || 0),
    savedAmount: Number(g.saved_amount || 0),
    targetDate: String(g.target_date || ''),
    note: String(g.note || ''),
    createdAt: g.created_at || new Date().toISOString(),
  }));

  const settings: UserSettings = {
    profileName: prof.full_name || fallbackName || 'Student',
    profileEmail: email || prof.email || '',
    collegeName: prof.college_name || '',
    avatarUrl: prof.avatar_url || '',
    currency: prof.currency || defaultSettings.currency,
    dateFormat: prof.date_format || defaultSettings.dateFormat,
    theme: prof.theme === 'dark' ? 'dark' : 'light',
    budgetAlertsEnabled: prof.budget_alerts_enabled ?? true,
    alertAt50: prof.alert_at_50 ?? true,
    alertAt75: prof.alert_at_75 ?? true,
    alertAt90: prof.alert_at_90 ?? true,
    alertAt100: prof.alert_at_100 ?? true,
  };

  return {
    categories,
    expenses,
    incomes,
    budgets,
    goals,
    settings,
  };
}

export async function saveProfileSettingsSupabase(userId: string, settings: UserSettings) {
  if (!supabase) return;
  await supabase.from('sma_profiles').upsert({
    id: userId,
    full_name: settings.profileName,
    email: settings.profileEmail,
    college_name: settings.collegeName,
    avatar_url: settings.avatarUrl,
    currency: settings.currency,
    date_format: settings.dateFormat,
    theme: settings.theme,
    budget_alerts_enabled: settings.budgetAlertsEnabled,
    alert_at_50: settings.alertAt50,
    alert_at_75: settings.alertAt75,
    alert_at_90: settings.alertAt90,
    alert_at_100: settings.alertAt100,
    updated_at: new Date().toISOString(),
  });
}

export async function uploadAvatarSupabase(userId: string, file: File, prevUrl?: string): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const extMatch = file.name.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'png';

  for (const bucket of AVATAR_BUCKETS) {
    const path =
      bucket === 'sma-avatars'
        ? `${userId}/avatar-${makeFileId()}.${ext}`
        : `${userId}/sma-avatars/avatar-${makeFileId()}.${ext}`;

    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        contentType: file.type || 'image/png',
        upsert: true,
      });

    if (!error) {
      await deleteAvatarSupabase(prevUrl);
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      return data.publicUrl;
    }
  }

  // Fallback to compressed inline image in sma_profiles.avatar_url if storage buckets are unavailable
  await deleteAvatarSupabase(prevUrl);
  return compressImageToDataUrl(file);
}

export async function deleteAvatarSupabase(prevUrl?: string) {
  if (!supabase || !prevUrl) return;
  const info = extractBucketAndPath(prevUrl);
  if (info) {
    await supabase.storage.from(info.bucket).remove([info.path]).catch(() => {});
  }
}

export async function upsertExpenseSupabase(userId: string, exp: ExpenseRecord) {
  if (!supabase) return;
  await supabase.from('sma_expenses').upsert({
    id: exp.id,
    user_id: userId,
    title: exp.title,
    amount: exp.amount,
    category_id: exp.categoryId,
    date: exp.date,
    payment_method: exp.paymentMethod,
    description: exp.description,
    notes: exp.notes,
    created_at: exp.createdAt,
  });
}

export async function deleteExpenseSupabase(userId: string, id: string) {
  if (!supabase) return;
  await supabase.from('sma_expenses').delete().eq('id', id).eq('user_id', userId);
}

export async function upsertIncomeSupabase(userId: string, inc: IncomeRecord) {
  if (!supabase) return;
  await supabase.from('sma_incomes').upsert({
    id: inc.id,
    user_id: userId,
    title: inc.title,
    amount: inc.amount,
    source: inc.source,
    date: inc.date,
    payment_method: inc.paymentMethod,
    notes: inc.notes,
    created_at: inc.createdAt,
  });
}

export async function deleteIncomeSupabase(userId: string, id: string) {
  if (!supabase) return;
  await supabase.from('sma_incomes').delete().eq('id', id).eq('user_id', userId);
}

export async function upsertCategorySupabase(userId: string, cat: SpendingCategory) {
  if (!supabase) return;
  await supabase.from('sma_categories').upsert({
    id: cat.id,
    user_id: userId,
    name: cat.name,
    icon: cat.icon,
    color: cat.color,
    is_default: Boolean(cat.isDefault),
  });
}

export async function deleteCategorySupabase(userId: string, id: string) {
  if (!supabase) return;
  await supabase.from('sma_categories').delete().eq('id', id).eq('user_id', userId);
}

export async function saveBudgetsSupabase(userId: string, budgets: BudgetSettings) {
  if (!supabase) return;
  await supabase.from('sma_budgets').upsert({
    user_id: userId,
    daily: budgets.daily,
    weekly: budgets.weekly,
    monthly: budgets.monthly,
    yearly: budgets.yearly,
    category_budgets: budgets.categoryBudgets,
    updated_at: new Date().toISOString(),
  });
}

export async function upsertGoalSupabase(userId: string, goal: SavingsGoal) {
  if (!supabase) return;
  await supabase.from('sma_goals').upsert({
    id: goal.id,
    user_id: userId,
    name: goal.name,
    target_amount: goal.targetAmount,
    saved_amount: goal.savedAmount,
    target_date: goal.targetDate,
    note: goal.note,
    created_at: goal.createdAt,
  });
}

export async function deleteGoalSupabase(userId: string, id: string) {
  if (!supabase) return;
  await supabase.from('sma_goals').delete().eq('id', id).eq('user_id', userId);
}

export async function clearUserFinanceDataSupabase(userId: string) {
  if (!supabase) return;
  await Promise.all([
    supabase.from('sma_expenses').delete().eq('user_id', userId),
    supabase.from('sma_incomes').delete().eq('user_id', userId),
    supabase.from('sma_goals').delete().eq('user_id', userId),
    saveBudgetsSupabase(userId, { daily: 0, weekly: 0, monthly: 0, yearly: 0, categoryBudgets: {} }),
  ]);
}
