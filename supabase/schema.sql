-- ============================================================================
-- Student Money Analyzer — Supabase Schema + RLS + Storage (Idempotent, No DROP)
-- Safe to run in a dedicated or shared Supabase project (sma_ prefix).
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. USER PROFILES & PREFERENCES
create table if not exists public.sma_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Student',
  email text not null default '',
  college_name text not null default '',
  avatar_url text not null default '',
  currency text not null default 'INR',
  date_format text not null default 'DD/MM/YYYY',
  theme text not null default 'light',
  budget_alerts_enabled boolean not null default true,
  alert_at_50 boolean not null default true,
  alert_at_75 boolean not null default true,
  alert_at_90 boolean not null default true,
  alert_at_100 boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 2. CATEGORIES
create table if not exists public.sma_categories (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text not null default 'Package',
  color text not null default '#64748b',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 3. EXPENSES
create table if not exists public.sma_expenses (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount numeric(14, 2) not null check (amount > 0),
  category_id text not null,
  date text not null,
  payment_method text not null default 'UPI',
  description text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 4. INCOMES
create table if not exists public.sma_incomes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount numeric(14, 2) not null check (amount > 0),
  source text not null default 'Pocket Money',
  date text not null,
  payment_method text not null default 'Bank Transfer',
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 5. BUDGETS
create table if not exists public.sma_budgets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  daily numeric(14, 2) not null default 0,
  weekly numeric(14, 2) not null default 0,
  monthly numeric(14, 2) not null default 0,
  yearly numeric(14, 2) not null default 0,
  category_budgets jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 6. SAVINGS GOALS
create table if not exists public.sma_goals (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(14, 2) not null check (target_amount > 0),
  saved_amount numeric(14, 2) not null default 0,
  target_date text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

-- 7. ROW-LEVEL SECURITY
alter table public.sma_profiles enable row level security;
alter table public.sma_categories enable row level security;
alter table public.sma_expenses enable row level security;
alter table public.sma_incomes enable row level security;
alter table public.sma_budgets enable row level security;
alter table public.sma_goals enable row level security;

do $$ begin create policy "Users read own sma profile" on public.sma_profiles for select using (auth.uid() = id); exception when duplicate_object then null; end $$;
do $$ begin create policy "Users insert own sma profile" on public.sma_profiles for insert with check (auth.uid() = id); exception when duplicate_object then null; end $$;
do $$ begin create policy "Users update own sma profile" on public.sma_profiles for update using (auth.uid() = id); exception when duplicate_object then null; end $$;
do $$ begin create policy "Users manage own sma categories" on public.sma_categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id); exception when duplicate_object then null; end $$;
do $$ begin create policy "Users manage own sma expenses" on public.sma_expenses for all using (auth.uid() = user_id) with check (auth.uid() = user_id); exception when duplicate_object then null; end $$;
do $$ begin create policy "Users manage own sma incomes" on public.sma_incomes for all using (auth.uid() = user_id) with check (auth.uid() = user_id); exception when duplicate_object then null; end $$;
do $$ begin create policy "Users manage own sma budgets" on public.sma_budgets for all using (auth.uid() = user_id) with check (auth.uid() = user_id); exception when duplicate_object then null; end $$;
do $$ begin create policy "Users manage own sma goals" on public.sma_goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id); exception when duplicate_object then null; end $$;

-- 8. STORAGE BUCKET FOR PROFILE AVATARS
insert into storage.buckets (id, name, public)
values ('sma-avatars', 'sma-avatars', true)
on conflict (id) do update set public = true;

do $$ begin
  create policy "SMA avatars are readable" on storage.objects for select using (bucket_id = 'sma-avatars');
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "SMA users upload own avatar" on storage.objects for insert with check (
    bucket_id = 'sma-avatars' and auth.role() = 'authenticated' and (storage.foldername(name))[1] = auth.uid()::text
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "SMA users update own avatar" on storage.objects for update using (
    bucket_id = 'sma-avatars' and auth.role() = 'authenticated' and (storage.foldername(name))[1] = auth.uid()::text
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "SMA users delete own avatar" on storage.objects for delete using (
    bucket_id = 'sma-avatars' and auth.role() = 'authenticated' and (storage.foldername(name))[1] = auth.uid()::text
  );
exception when duplicate_object then null;
end $$;

-- 9. EXPLICIT POSTGRES TABLE PRIVILEGES & CACHE RELOAD
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.sma_profiles, public.sma_categories, public.sma_expenses, public.sma_incomes, public.sma_budgets, public.sma_goals to authenticated;

notify pgrst, 'reload schema';
