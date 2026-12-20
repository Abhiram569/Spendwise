# SpendWise Architecture

## Overview

SpendWise uses the **Next.js App Router** with a clear separation between UI components, pure financial calculation modules, Zod validation schemas, and Supabase data access.

## Dual Runtime Modes

1. **Supabase Mode (Production)**:
   - Activated automatically when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured.
   - Sessions are stored in secure HTTP cookies via `@supabase/ssr`.
   - `src/middleware.ts` refreshes cookies and verifies authentication using `supabase.auth.getUser()`, redirecting unauthenticated requests from protected routes to `/login`.
   - Every table enforces PostgreSQL Row Level Security (RLS).

2. **Development / Demo Mode (Fallback when credentials are absent)**:
   - Allows exploring every screen and CRUD workflow without external setup.
   - Uses a persistent banner on every authenticated screen to clearly distinguish sample data from real user records.
   - Persists mutations in `localStorage` under `spendwise_demo_dataset_v1`, with a one-click reset action.
   - Never shared with real authenticated Supabase users.

## Financial Calculation Principles

All core math lives in `src/lib/calculations/finance.ts` as pure, unit-tested functions:

- **Total Balance** = `opening_balance + sum(income) - sum(expense)` up through the reference end date.
- **Budget Deduplication**: Each individual budget tracks all matching category expenses inside `[start_date, end_date]`. Aggregate totals across overlapping budgets deduplicate transaction IDs so no expense is double-counted.
- **Savings Goals**: Contributions increment `savings_goals.current_amount` (via PostgreSQL trigger in Supabase mode). Contributions do **not** create expense transactions unless the user explicitly checks *"Also record as an expense transaction"*.
- **Recurring Payments**: Confirmation calls `confirm_recurring_payment()` (atomic RPC in Supabase mode) with a unique partial index on `(recurring_payment_id, recurring_occurrence_date)` to prevent duplicate charges.
- **Insights & Notifications**: Deterministically computed from actual records with `dedupe_key` deduplication. No AI analysis is claimed or fabricated.

## Security Model

- All user-owned tables have RLS enabled (`select`, `insert`, `update`, `delete`).
- Client components never receive `SUPABASE_SERVICE_ROLE_KEY` or `CRON_SECRET`.
- Input validation runs with Zod schemas (`src/lib/validation/schemas.ts`) and database `CHECK` constraints.
- CSV exports escape spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- HTTP security headers are set globally in `next.config.ts`.
