-- =============================================================================
-- SpendWise Initial PostgreSQL Schema & Row Level Security (RLS)
-- Compatible with Supabase PostgreSQL 15+
-- =============================================================================

-- Enable pgcrypto for gen_random_uuid()
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Utility trigger function: maintain updated_at timestamps automatically
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. PROFILES
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. USER_PREFERENCES
-- -----------------------------------------------------------------------------
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  currency text not null default 'INR' check (currency in ('INR', 'USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD')),
  theme text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  date_format text not null default 'DD MMM YYYY' check (date_format in ('DD MMM YYYY', 'YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY')),
  budget_start_day integer not null default 1 check (budget_start_day between 1 and 28),
  opening_balance numeric(14, 2) not null default 0,
  notification_preferences jsonb not null default jsonb_build_object(
    'budgetAlerts', true,
    'recurringReminders', true,
    'goalMilestones', true,
    'monthlyReports', true,
    'browserNotifications', false
  ),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. RECURRING_PAYMENTS (created before transactions for FK reference)
-- -----------------------------------------------------------------------------
create table if not exists public.recurring_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  amount numeric(14, 2) not null check (amount > 0),
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
  category text not null check (char_length(trim(category)) between 1 and 60),
  next_payment_date date not null,
  payment_method text not null check (payment_method in ('Cash', 'UPI', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Other')),
  reminder_enabled boolean not null default true,
  reminder_days_before integer not null default 3 check (reminder_days_before between 0 and 30),
  is_active boolean not null default true,
  last_paid_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_recurring_user_next_date
  on public.recurring_payments (user_id, is_active, next_payment_date);

drop trigger if exists trg_recurring_payments_updated_at on public.recurring_payments;
create trigger trg_recurring_payments_updated_at
  before update on public.recurring_payments
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. TRANSACTIONS
-- -----------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null check (char_length(trim(description)) between 1 and 200),
  amount numeric(14, 2) not null check (amount > 0),
  type text not null check (type in ('income', 'expense')),
  category text not null check (char_length(trim(category)) between 1 and 60),
  transaction_date date not null,
  payment_method text not null check (payment_method in ('Cash', 'UPI', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Other')),
  notes text check (notes is null or char_length(notes) <= 1000),
  recurring_payment_id uuid references public.recurring_payments(id) on delete set null,
  recurring_occurrence_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, transaction_date desc);

create index if not exists idx_transactions_user_type_category
  on public.transactions (user_id, type, category);

-- Idempotency guarantee: prevents duplicate transactions for the same recurring occurrence
create unique index if not exists idx_transactions_recurring_idempotent
  on public.transactions (recurring_payment_id, recurring_occurrence_date)
  where recurring_payment_id is not null and recurring_occurrence_date is not null;

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. BUDGETS
-- -----------------------------------------------------------------------------
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  category text not null check (char_length(trim(category)) between 1 and 60),
  amount numeric(14, 2) not null check (amount > 0),
  start_date date not null,
  end_date date not null,
  alert_threshold integer not null default 80 check (alert_threshold between 1 and 100),
  warning_threshold integer not null default 70 check (warning_threshold between 1 and 100),
  critical_threshold integer not null default 90 check (critical_threshold between 1 and 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint budgets_valid_dates check (end_date >= start_date),
  constraint budgets_valid_thresholds check (warning_threshold <= critical_threshold)
);

create index if not exists idx_budgets_user_dates
  on public.budgets (user_id, start_date, end_date);

create index if not exists idx_budgets_user_category
  on public.budgets (user_id, category);

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. SAVINGS_GOALS
-- -----------------------------------------------------------------------------
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  target_amount numeric(14, 2) not null check (target_amount > 0),
  current_amount numeric(14, 2) not null default 0 check (current_amount >= 0),
  target_date date,
  description text check (description is null or char_length(description) <= 500),
  icon text not null default 'target',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_savings_goals_user
  on public.savings_goals (user_id, created_at desc);

drop trigger if exists trg_savings_goals_updated_at on public.savings_goals;
create trigger trg_savings_goals_updated_at
  before update on public.savings_goals
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. GOAL_CONTRIBUTIONS
-- -----------------------------------------------------------------------------
create table if not exists public.goal_contributions (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  contribution_date date not null,
  note text check (note is null or char_length(note) <= 300),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_goal_contributions_goal
  on public.goal_contributions (goal_id, contribution_date desc);

create index if not exists idx_goal_contributions_user
  on public.goal_contributions (user_id, contribution_date desc);

-- Ensure contribution belongs to same user as target goal & maintain current_amount atomically
create or replace function public.handle_goal_contribution_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_goal_owner uuid;
begin
  if (tg_op = 'INSERT') then
    select user_id into v_goal_owner from public.savings_goals where id = new.goal_id;
    if v_goal_owner is null or v_goal_owner <> new.user_id then
      raise exception 'Savings goal not found or access denied';
    end if;
    update public.savings_goals
      set current_amount = current_amount + new.amount
      where id = new.goal_id and user_id = new.user_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.savings_goals
      set current_amount = greatest(0, current_amount - old.amount)
      where id = old.goal_id and user_id = old.user_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_goal_contributions_sync on public.goal_contributions;
create trigger trg_goal_contributions_sync
  after insert or delete on public.goal_contributions
  for each row execute function public.handle_goal_contribution_change();

-- -----------------------------------------------------------------------------
-- 8. NOTIFICATIONS
-- -----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 140),
  message text not null check (char_length(trim(message)) between 1 and 600),
  kind text not null default 'info' check (kind in ('info', 'warning', 'danger', 'success')),
  dedupe_key text,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_user_created
  on public.notifications (user_id, created_at desc);

create unique index if not exists idx_notifications_user_dedupe
  on public.notifications (user_id, dedupe_key)
  where dedupe_key is not null;

-- -----------------------------------------------------------------------------
-- Auto-provision profile + default preferences on new user signup
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1), 'SpendWise User');

  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, v_name, new.raw_user_meta_data ->> 'avatar_url')
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Atomic RPC: confirm a recurring payment and advance its schedule idempotently
-- -----------------------------------------------------------------------------
create or replace function public.confirm_recurring_payment(
  p_recurring_id uuid,
  p_paid_date date default current_date
)
returns public.transactions
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_rec public.recurring_payments;
  v_tx public.transactions;
  v_next_date date;
  v_uid uuid;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_rec
    from public.recurring_payments
    where id = p_recurring_id and user_id = v_uid
    for update;

  if not found then
    raise exception 'Recurring payment not found';
  end if;

  -- Create expense transaction idempotently for this scheduled occurrence
  insert into public.transactions (
    user_id, description, amount, type, category, transaction_date, payment_method, notes,
    recurring_payment_id, recurring_occurrence_date
  )
  values (
    v_uid,
    v_rec.name,
    v_rec.amount,
    'expense',
    v_rec.category,
    p_paid_date,
    v_rec.payment_method,
    'Confirmed from recurring payment schedule (' || v_rec.frequency || ')',
    v_rec.id,
    v_rec.next_payment_date
  )
  on conflict (recurring_payment_id, recurring_occurrence_date) do nothing
  returning * into v_tx;

  if v_tx.id is null then
    select * into v_tx
      from public.transactions
      where recurring_payment_id = v_rec.id
        and recurring_occurrence_date = v_rec.next_payment_date
        and user_id = v_uid;
    return v_tx;
  end if;

  v_next_date := case v_rec.frequency
    when 'daily' then v_rec.next_payment_date + interval '1 day'
    when 'weekly' then v_rec.next_payment_date + interval '7 days'
    when 'monthly' then v_rec.next_payment_date + interval '1 month'
    when 'quarterly' then v_rec.next_payment_date + interval '3 months'
    when 'yearly' then v_rec.next_payment_date + interval '1 year'
  end::date;

  update public.recurring_payments
    set last_paid_date = p_paid_date,
        next_payment_date = v_next_date
    where id = v_rec.id and user_id = v_uid;

  return v_tx;
end;
$$;

-- -----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) — STRICT USER ISOLATION ON ALL 8 TABLES
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.savings_goals enable row level security;
alter table public.goal_contributions enable row level security;
alter table public.recurring_payments enable row level security;
alter table public.notifications enable row level security;

-- profiles
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users can delete own profile" on public.profiles
  for delete using (auth.uid() = id);

-- user_preferences
create policy "Users can view own preferences" on public.user_preferences
  for select using (auth.uid() = user_id);
create policy "Users can insert own preferences" on public.user_preferences
  for insert with check (auth.uid() = user_id);
create policy "Users can update own preferences" on public.user_preferences
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own preferences" on public.user_preferences
  for delete using (auth.uid() = user_id);

-- transactions
create policy "Users can view own transactions" on public.transactions
  for select using (auth.uid() = user_id);
create policy "Users can insert own transactions" on public.transactions
  for insert with check (auth.uid() = user_id);
create policy "Users can update own transactions" on public.transactions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own transactions" on public.transactions
  for delete using (auth.uid() = user_id);

-- budgets
create policy "Users can view own budgets" on public.budgets
  for select using (auth.uid() = user_id);
create policy "Users can insert own budgets" on public.budgets
  for insert with check (auth.uid() = user_id);
create policy "Users can update own budgets" on public.budgets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own budgets" on public.budgets
  for delete using (auth.uid() = user_id);

-- savings_goals
create policy "Users can view own savings goals" on public.savings_goals
  for select using (auth.uid() = user_id);
create policy "Users can insert own savings goals" on public.savings_goals
  for insert with check (auth.uid() = user_id);
create policy "Users can update own savings goals" on public.savings_goals
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own savings goals" on public.savings_goals
  for delete using (auth.uid() = user_id);

-- goal_contributions
create policy "Users can view own goal contributions" on public.goal_contributions
  for select using (auth.uid() = user_id);
create policy "Users can insert own goal contributions" on public.goal_contributions
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.savings_goals g
      where g.id = goal_id and g.user_id = auth.uid()
    )
  );
create policy "Users can delete own goal contributions" on public.goal_contributions
  for delete using (auth.uid() = user_id);

-- recurring_payments
create policy "Users can view own recurring payments" on public.recurring_payments
  for select using (auth.uid() = user_id);
create policy "Users can insert own recurring payments" on public.recurring_payments
  for insert with check (auth.uid() = user_id);
create policy "Users can update own recurring payments" on public.recurring_payments
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own recurring payments" on public.recurring_payments
  for delete using (auth.uid() = user_id);

-- notifications
create policy "Users can view own notifications" on public.notifications
  for select using (auth.uid() = user_id);
create policy "Users can insert own notifications" on public.notifications
  for insert with check (auth.uid() = user_id);
create policy "Users can update own notifications" on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own notifications" on public.notifications
  for delete using (auth.uid() = user_id);
