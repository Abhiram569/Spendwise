# SpendWise

> **Understand your money. Control your future.**

SpendWise is a production-quality personal finance management SaaS application built with **Next.js (App Router)**, **TypeScript (strict mode)**, **Tailwind CSS**, **Recharts**, and **Supabase PostgreSQL** with strict **Row Level Security (RLS)**.

Designed for college students, young professionals, freelancers, and households managing monthly expenses — defaulting to **INR (`₹`)**, **`en-IN`** locale, and **`DD MMM YYYY`** date formatting, with configurable multi-currency display support.

---

## Screenshots

> Add real screenshots after launching locally or deploying to Vercel:
> - `docs/screenshots/landing.png` — Public landing page
> - `docs/screenshots/dashboard.png` — Main overview dashboard (dark mode)
> - `docs/screenshots/transactions.png` — Transaction management & filters
> - `docs/screenshots/analytics.png` — Financial analytics & category trends

---

## Features

- **Public SaaS Landing Page (`/`)**: Responsive hero, dashboard preview built from real UI components, feature highlights, how-it-works, analytics preview, security overview, FAQ accordion, and dark/light theme toggle.
- **Authentication (`/login`, `/signup`, `/forgot-password`, `/reset-password`)**: Supabase Auth email/password sign-up, verification flow, login, logout, password reset, session persistence via `@supabase/ssr` cookies, and middleware route protection.
- **Development / Demo Mode**: Automatically available when Supabase credentials are not configured (clearly labelled with a persistent banner), backed by realistic multi-month INR sample data isolated locally in your browser with one-click reset.
- **Overview Dashboard (`/dashboard`)**:
  - Four live financial summary cards (`Total Balance = opening balance + net transactions`, `Total Income`, `Total Expenses`, `Net Savings`) with month-over-month deltas.
  - Responsive Income vs Expenses vs Net Savings area chart with Weekly / Monthly / Yearly views.
  - Expense category donut breakdown with totals and percentages.
  - Recent transactions table with quick navigation to full history.
  - Deduplicated monthly budget overview.
  - Deterministic financial insights calculated strictly from real records.
- **Transaction Management (`/transactions`)**: Full CRUD with validated Add/Edit modal, details drawer/dialog, search, type tabs, category/payment-method/date filters, sortable columns, pagination, delete confirmation, and formula-safe CSV export.
- **Budget Management (`/budgets`)**: Category budgets with configurable green/amber/red thresholds, alert triggers, overlapping-budget warnings, deduplicated summary totals, and active/historical tabs.
- **Analytics (`/analytics`)**: Preset and custom date ranges, savings rate, average daily expenses, income vs expense comparison bars, savings trend line, top categories chart, and payment method breakdown.
- **Savings Goals (`/goals`)**: Create/edit/delete goals, target date tracking, contribution history, and opt-in "record as expense" checkbox (off by default to prevent double-counting).
- **Recurring Payments (`/recurring`)**: Subscription/bill tracking (`daily`, `weekly`, `monthly`, `quarterly`, `yearly`), pause/resume, monthly and yearly estimates, and idempotent **Mark Paid** confirmation.
- **Reports & Exports (`/reports`)**: Monthly expense, monthly income, category breakdown, yearly summary, and budget performance previews with CSV and branded **SpendWise PDF** downloads.
- **Notifications**: Deterministic in-app alert system with deduplication keys, dropdown tray, and mark-as-read controls. Optional explicit browser notification permission toggle.
- **Profile & Settings (`/profile`, `/settings`)**: Profile management, currency/date/theme/opening balance preferences, notification toggles, password updates, full JSON/CSV personal data export, and record deletion danger zone.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 + CSS custom properties (dark-first + light mode) |
| UI Primitives | Radix UI (shadcn/ui architecture) + Lucide React |
| Charts | Recharts |
| Forms & Validation | React Hook Form + Zod |
| Backend / DB / Auth | Supabase (PostgreSQL, Auth, RLS, `@supabase/ssr`) |
| Dates & Exports | `date-fns`, `jspdf`, `jspdf-autotable` |
| Notifications | Sonner |
| Testing | Vitest + Playwright |

---

## Architecture Overview

See [`docs/architecture.md`](docs/architecture.md) for full details.

```text
src/
├── app/
│   ├── (public) page.tsx                # Public landing page (/)
│   ├── (auth)/                          # /login, /signup, /forgot-password, /reset-password
│   ├── (app)/                           # Protected app routes (/dashboard, /transactions, ...)
│   ├── auth/callback/route.ts           # Supabase PKCE email verification/reset callback
│   └── api/cron/recurring-reminders/    # Optional CRON_SECRET-protected reminder endpoint
├── components/
│   ├── brand/                           # SpendWise logo
│   ├── charts/                          # Recharts visualizations
│   ├── landing/                         # Public landing page UI
│   ├── layout/                          # AppShell (Sidebar, TopNav, DemoBanner, Notifications)
│   ├── providers/                       # Theme + SpendWise dual-mode data provider
│   ├── transactions/                    # Transaction Add/Edit modal
│   └── ui/                              # Reusable accessible UI primitives
├── lib/
│   ├── calculations/finance.ts          # Pure, unit-tested financial logic
│   ├── validation/schemas.ts            # Zod schemas shared across forms & checks
│   ├── supabase/                        # Browser, server, and middleware Supabase clients
│   ├── constants.ts                     # Categories, currencies, payment methods, colors
│   ├── demo-data.ts                     # Multi-month sample dataset for Demo Mode
│   ├── env.ts                           # Safe env detection helpers
│   ├── format.ts                        # Currency (en-IN) & date (DD MMM YYYY) formatting
│   └── reports.ts                       # CSV (formula-safe) and PDF report generators
├── types/domain.ts                      # Strict TypeScript domain interfaces
└── middleware.ts                        # Cookie-based session refresh & route protection
supabase/
└── migrations/0001_initial_schema.sql   # Full schema, triggers, atomic RPC, and RLS policies
tests/
├── finance.test.ts                      # Vitest financial calculation & CSV tests
├── validation.test.ts                   # Vitest Zod & RLS policy coverage tests
└── e2e/spendwise.spec.ts                # Playwright desktop & mobile E2E smoke tests
```

---

## Installation & Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/<your-username>/spendwise.git
cd spendwise
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_ENABLE_DEMO_MODE=false

# Server-only secrets (NEVER prefix with NEXT_PUBLIC_)
CRON_SECRET=your-long-random-secret
# SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

> **Note:** If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are omitted, SpendWise automatically runs in clearly labelled **Development / Demo Mode** so you can explore the complete UI and CRUD workflows locally.

---

## Supabase & Database Migration Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. In **Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:3000` (or your production Vercel URL).
   - Add Redirect URLs:
     - `http://localhost:3000/auth/callback`
     - `https://your-domain.vercel.app/auth/callback`
3. Apply the SQL migration in `supabase/migrations/0001_initial_schema.sql`:
   - **Option A (Dashboard)**: Open **SQL Editor**, paste the contents of `supabase/migrations/0001_initial_schema.sql`, and click **Run**.
   - **Option B (Supabase CLI)**:
     ```bash
     npx supabase link --project-ref <your-project-ref>
     npx supabase db push
     ```
4. Verify in **Table Editor** that all 8 tables exist with RLS enabled (`profiles`, `user_preferences`, `transactions`, `budgets`, `savings_goals`, `goal_contributions`, `recurring_payments`, `notifications`).

Full schema documentation: [`docs/database-schema.md`](docs/database-schema.md).

---

## Running Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Running Checks & Tests

```bash
npm run typecheck     # TypeScript strict mode check
npm run lint          # ESLint check
npm run test          # Vitest unit tests
npm run build         # Production Next.js build
npm run test:e2e      # Playwright E2E smoke tests (requires built app)
```

---

## Optional Scheduled Recurring Reminders

SpendWise intentionally does **not** auto-charge or silently create duplicate expense transactions. To generate server-side upcoming-bill **reminder notifications** automatically on a schedule, configure a cron job (e.g., Vercel Cron or GitHub Actions) calling:

```http
GET /api/cron/recurring-reminders
Authorization: Bearer <CRON_SECRET>
```

Required server-only env vars for this optional endpoint: `CRON_SECRET` and `SUPABASE_SERVICE_ROLE_KEY`.

---

## Deployment (Vercel + Supabase)

1. Push this repository to GitHub (never commit `.env` or `.env.local`).
2. Import the repository in [Vercel](https://vercel.com).
3. Configure the environment variables in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` (`https://your-app.vercel.app`)
   - `NEXT_PUBLIC_ENABLE_DEMO_MODE` (`false` for strict production, or `true` to showcase demo mode)
   - `CRON_SECRET` (optional)
   - `SUPABASE_SERVICE_ROLE_KEY` (optional, server-only)
4. Add your production domain callback URL (`https://your-app.vercel.app/auth/callback`) in Supabase Auth settings.
5. Deploy and verify sign-up, email verification, RLS isolation between two separate test accounts, and PDF/CSV exports.

---

## Security Notes

- **Row Level Security (RLS)** is enabled on all 8 user-owned tables with policies scoped strictly to `auth.uid()`.
- **No manual password storage** — handled exclusively by Supabase Auth.
- **No secret keys in client code** — `SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET` are strictly server-side.
- **Verified sessions** — middleware and client mutations derive identity from `supabase.auth.getUser()`.
- **Idempotency** — unique partial index on `(recurring_payment_id, recurring_occurrence_date)` and RPC transaction locking prevent duplicate recurring payment expenses.
- **CSV Formula Injection Protection** — exported cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are safely escaped.
- **Security Headers** — `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` configured in `next.config.ts`.
- **Open-redirect protection** — `next` redirect parameters are validated as relative same-origin paths.

---

## Future Improvements

- Live FX exchange-rate conversion when switching currencies across mixed-currency transactions.
- Receipt image uploads stored in private Supabase Storage buckets with signed URLs.
- Server-side account deletion endpoint using Supabase Admin API with step-up re-authentication.
- Rate limiting via Upstash Redis / Vercel Edge middleware on sensitive API routes.
- CSV / bank statement bulk import with column mapping and duplicate detection.

---

## License

MIT — see [`LICENSE`](LICENSE).
