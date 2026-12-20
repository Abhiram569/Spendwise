# SpendWise Database Schema

Migration source: [`supabase/migrations/0001_initial_schema.sql`](../supabase/migrations/0001_initial_schema.sql).

## Tables (All RLS Enabled)

### 1. `profiles`
- `id` (`uuid`, PK, FK → `auth.users.id ON DELETE CASCADE`)
- `full_name` (`text`, NOT NULL, 1–120 chars)
- `avatar_url` (`text`, nullable)
- `created_at`, `updated_at` (`timestamptz`)

### 2. `user_preferences`
- `user_id` (`uuid`, PK, FK → `auth.users.id ON DELETE CASCADE`)
- `currency` (`text`, CHECK in `INR, USD, EUR, GBP, JPY, CAD, AUD`, default `'INR'`)
- `theme` (`text`, CHECK in `dark, light, system`, default `'dark'`)
- `date_format` (`text`, default `'DD MMM YYYY'`)
- `budget_start_day` (`integer`, CHECK 1–28, default `1`)
- `opening_balance` (`numeric(14,2)`, default `0`)
- `notification_preferences` (`jsonb`)
- `created_at`, `updated_at` (`timestamptz`)

### 3. `recurring_payments`
- `id` (`uuid`, PK)
- `user_id` (`uuid`, FK → `auth.users.id ON DELETE CASCADE`)
- `name` (`text`, NOT NULL)
- `amount` (`numeric(14,2)`, CHECK `> 0`)
- `frequency` (`text`, CHECK in `daily, weekly, monthly, quarterly, yearly`)
- `category` (`text`, NOT NULL)
- `next_payment_date` (`date`, NOT NULL)
- `payment_method` (`text`, CHECK valid methods)
- `reminder_enabled` (`boolean`, default `true`)
- `reminder_days_before` (`integer`, CHECK 0–30, default `3`)
- `is_active` (`boolean`, default `true`)
- `last_paid_date` (`date`, nullable)
- `created_at`, `updated_at` (`timestamptz`)

### 4. `transactions`
- `id` (`uuid`, PK)
- `user_id` (`uuid`, FK → `auth.users.id ON DELETE CASCADE`)
- `description` (`text`, NOT NULL)
- `amount` (`numeric(14,2)`, CHECK `> 0`)
- `type` (`text`, CHECK in `income, expense`)
- `category` (`text`, NOT NULL)
- `transaction_date` (`date`, NOT NULL)
- `payment_method` (`text`, CHECK valid methods)
- `notes` (`text`, nullable)
- `recurring_payment_id` (`uuid`, nullable, FK → `recurring_payments.id ON DELETE SET NULL`)
- `recurring_occurrence_date` (`date`, nullable)
- Unique partial index `idx_transactions_recurring_idempotent` on `(recurring_payment_id, recurring_occurrence_date)` prevents duplicate recurring entries.

### 5. `budgets`
- `id` (`uuid`, PK)
- `user_id` (`uuid`, FK → `auth.users.id ON DELETE CASCADE`)
- `name` (`text`, NOT NULL)
- `category` (`text`, NOT NULL)
- `amount` (`numeric(14,2)`, CHECK `> 0`)
- `start_date`, `end_date` (`date`, CHECK `end_date >= start_date`)
- `alert_threshold`, `warning_threshold`, `critical_threshold` (`integer`, CHECK 1–100 & `warning <= critical`)

### 6. `savings_goals`
- `id` (`uuid`, PK)
- `user_id` (`uuid`, FK → `auth.users.id ON DELETE CASCADE`)
- `name` (`text`, NOT NULL)
- `target_amount` (`numeric(14,2)`, CHECK `> 0`)
- `current_amount` (`numeric(14,2)`, CHECK `>= 0`)
- `target_date` (`date`, nullable)
- `description` (`text`, nullable)
- `icon` (`text`, default `'target'`)

### 7. `goal_contributions`
- `id` (`uuid`, PK)
- `goal_id` (`uuid`, FK → `savings_goals.id ON DELETE CASCADE`)
- `user_id` (`uuid`, FK → `auth.users.id ON DELETE CASCADE`)
- `amount` (`numeric(14,2)`, CHECK `> 0`)
- `contribution_date` (`date`, NOT NULL)
- `note` (`text`, nullable)
- Trigger `trg_goal_contributions_sync` verifies goal ownership and updates `savings_goals.current_amount` atomically on insert/delete.

### 8. `notifications`
- `id` (`uuid`, PK)
- `user_id` (`uuid`, FK → `auth.users.id ON DELETE CASCADE`)
- `title`, `message` (`text`, NOT NULL)
- `kind` (`text`, CHECK in `info, warning, danger, success`)
- `dedupe_key` (`text`, nullable)
- `is_read` (`boolean`, default `false`)
- Unique partial index on `(user_id, dedupe_key)` prevents alert spam.

## RPC Functions & Triggers

- `public.handle_new_user()` — Auto-creates `profiles` and `user_preferences` rows on new `auth.users` signup.
- `public.confirm_recurring_payment(p_recurring_id, p_paid_date)` — Locks the recurring schedule row, inserts the expense idempotently, and advances `next_payment_date` in one transaction.
- `public.set_updated_at()` — Maintains `updated_at` timestamps across mutable tables.
