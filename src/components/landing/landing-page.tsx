"use client";

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Download,
  Lock,
  Menu,
  Moon,
  PiggyBank,
  Repeat,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { SpendWiseLogo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const FEATURES = [
  {
    icon: Wallet,
    title: "Smart Expense Tracking",
    description:
      "Log income and expenses in seconds with categories, payment methods, search, sorting, and instant filters.",
  },
  {
    icon: BarChart3,
    title: "Monthly Budget Management",
    description:
      "Set category caps with configurable warning and critical thresholds. Overlapping budgets never double-count spending.",
  },
  {
    icon: Sparkles,
    title: "Deterministic Financial Insights",
    description:
      "Spot month-over-month shifts, top spending categories, and budget utilization derived strictly from your records.",
  },
  {
    icon: PiggyBank,
    title: "Savings Goals",
    description:
      "Track laptops, trips, or emergency funds with contribution logs and target dates without accidental double-counting.",
  },
  {
    icon: Repeat,
    title: "Recurring Payment Tracking",
    description:
      "Manage subscriptions and bills with monthly and yearly cost estimates plus idempotent payment confirmation.",
  },
  {
    icon: Download,
    title: "Downloadable Reports",
    description:
      "Export clean CSV spreadsheets (formula-injection protected) and branded PDF financial summaries anytime.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Create your secure workspace",
    description:
      "Sign up with Supabase Auth or explore immediately in isolated local Demo Mode using INR sample data.",
  },
  {
    step: "02",
    title: "Record income, expenses & budgets",
    description:
      "Set your opening balance, add everyday transactions across UPI, cards, or cash, and define monthly budgets.",
  },
  {
    step: "03",
    title: "Review trends & export reports",
    description:
      "Understand savings rate, recurring commitments, and category breakdowns, then download PDF or CSV summaries.",
  },
];

const FAQS = [
  {
    q: "Is INR supported as the default currency?",
    a: "Yes. SpendWise defaults to INR (₹), the en-IN locale, and DD MMM YYYY date formatting, with configurable support for USD, EUR, GBP, JPY, CAD, and AUD.",
  },
  {
    q: "How is my financial data kept private?",
    a: "Every database table enforces PostgreSQL Row Level Security (RLS) scoped to auth.uid(). Server-side checks derive identity strictly from verified Supabase sessions, and no secret keys are exposed to the browser.",
  },
  {
    q: "Does SpendWise double-count savings goals or overlapping budgets?",
    a: "No. Savings goal contributions are tracked separately unless you explicitly choose to record a corresponding expense transaction. Budget summary totals deduplicate transactions across overlapping date ranges.",
  },
  {
    q: "What happens if Supabase credentials aren't configured yet?",
    a: "SpendWise switches into a clearly labelled Development / Demo Mode backed by realistic multi-month sample data stored locally in your browser. Once you add your Supabase keys, real authentication and PostgreSQL persistence activate automatically.",
  },
];

const PREVIEW_BARS = [
  { label: "Jul", inc: 68, exp: 48 },
  { label: "Aug", inc: 73, exp: 51 },
  { label: "Sep", inc: 75, exp: 54 },
  { label: "Oct", inc: 82, exp: 56 },
  { label: "Nov", inc: 80, exp: 62 },
  { label: "Dec", inc: 86, exp: 60 },
];

export function LandingPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)]/80 bg-[var(--bg-primary)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="SpendWise Home">
            <SpendWiseLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-[var(--text-secondary)] md:flex">
            <a href="#features" className="transition-colors hover:text-[var(--text-primary)]">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-[var(--text-primary)]">
              How it works
            </a>
            <a href="#analytics" className="transition-colors hover:text-[var(--text-primary)]">
              Analytics
            </a>
            <a href="#security" className="transition-colors hover:text-[var(--text-primary)]">
              Security
            </a>
            <a href="#faq" className="transition-colors hover:text-[var(--text-primary)]">
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {mounted && theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] md:hidden"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {menuOpen ? (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm">
              <a href="#features" onClick={() => setMenuOpen(false)} className="py-1 text-[var(--text-secondary)]">
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="py-1 text-[var(--text-secondary)]">
                How it works
              </a>
              <a href="#security" onClick={() => setMenuOpen(false)} className="py-1 text-[var(--text-secondary)]">
                Security
              </a>
              <a href="#faq" onClick={() => setMenuOpen(false)} className="py-1 text-[var(--text-secondary)]">
                FAQ
              </a>
              <div className="mt-2 flex gap-2">
                <Button variant="outline" className="flex-1" asChild>
                  <Link href="/login">Log in</Link>
                </Button>
                <Button className="flex-1" asChild>
                  <Link href="/signup">Get Started</Link>
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(139,124,255,0.18),transparent)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
          <Badge className="mb-5 px-3 py-1">
            Personal Finance SaaS • Default INR (₹)
          </Badge>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Take control of your money,{" "}
            <span className="text-[var(--accent-primary)]">
              one decision at a time.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-[var(--text-secondary)] sm:text-lg">
            Track expenses, manage budgets and understand your financial habits
            with SpendWise. Built for students, young professionals, freelancers,
            and households.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" asChild className="w-full sm:w-auto">
              <Link href="/signup">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="w-full sm:w-auto">
              <a href="#features">Explore Features</a>
            </Button>
          </div>
          <p className="mt-4 text-xs text-[var(--text-secondary)]">
            Illustrative preview below — live dashboards compute strictly from your database records.
          </p>

          {/* Dashboard Preview built from real UI cards */}
          <div className="mx-auto mt-14 max-w-5xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 shadow-2xl sm:p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--status-danger)]/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--status-warning)]/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--status-success)]/80" />
                <span className="ml-2 text-xs text-[var(--text-secondary)]">
                  SpendWise Overview Preview (Sample Layout)
                </span>
              </div>
              <Badge variant="secondary">INR • en-IN</Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 text-left lg:grid-cols-4">
              {[
                { label: "Total Balance", value: "₹52,700", delta: "+16.5%", tone: "text-[var(--status-success)]" },
                { label: "Total Income", value: "₹25,000", delta: "+6.4%", tone: "text-[var(--status-success)]" },
                { label: "Total Expenses", value: "₹17,500", delta: "-3.3%", tone: "text-[var(--status-success)]" },
                { label: "Net Savings", value: "₹7,500", delta: "30.0% rate", tone: "text-[var(--accent-primary)]" },
              ].map((stat) => (
                <Card key={stat.label} className="p-4">
                  <p className="text-xs text-[var(--text-secondary)]">{stat.label}</p>
                  <p className="mt-1.5 text-lg font-semibold tabular-nums sm:text-xl">
                    {stat.value}
                  </p>
                  <p className={`mt-1 text-xs font-medium ${stat.tone}`}>{stat.delta}</p>
                </Card>
              ))}
            </div>

            <div className="mt-3 grid gap-3 text-left lg:grid-cols-3">
              <Card className="p-4 lg:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Income vs Expenses</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      6-month illustrative trend
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[var(--status-success)]" />
                      Income
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
                      Expenses
                    </span>
                  </div>
                </div>
                <div className="flex h-40 items-end gap-3 sm:gap-5">
                  {PREVIEW_BARS.map((bar) => (
                    <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
                      <div className="flex h-32 w-full items-end justify-center gap-1.5">
                        <div
                          className="w-3 rounded-t-md bg-[var(--status-success)]/85 sm:w-4"
                          style={{ height: `${bar.inc}%` }}
                        />
                        <div
                          className="w-3 rounded-t-md bg-[var(--accent-primary)]/85 sm:w-4"
                          style={{ height: `${bar.exp}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {bar.label}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-4">
                <p className="text-sm font-semibold">Budget Snapshot</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Color-coded utilization bars
                </p>
                <div className="mt-4 space-y-4">
                  {[
                    { name: "Food", spent: "₹4,000 / ₹5,000", pct: 80, bar: "bg-[var(--status-warning)]" },
                    { name: "Transportation", spent: "₹2,000 / ₹2,500", pct: 80, bar: "bg-[var(--status-warning)]" },
                    { name: "Shopping", spent: "₹3,000 / ₹3,200", pct: 94, bar: "bg-[var(--status-danger)]" },
                    { name: "Entertainment", spent: "₹1,000 / ₹1,500", pct: 67, bar: "bg-[var(--status-success)]" },
                  ].map((b) => (
                    <div key={b.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">{b.name}</span>
                        <span className="tabular-nums text-[var(--text-secondary)]">
                          {b.spent}
                        </span>
                      </div>
                      <Progress value={b.pct} indicatorClassName={b.bar} />
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="text-center">
          <Badge variant="secondary">Core Capabilities</Badge>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Everything you need to master personal finance
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
            Focused workflows designed around clarity, accurate calculations, and
            zero spreadsheet friction.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <Card
              key={feature.title}
              className="p-6 transition-all duration-150 hover:border-[var(--accent-primary)]/50 hover:bg-[var(--bg-elevated)]/60"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {feature.description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* How it Works */}
      <section
        id="how-it-works"
        className="border-y border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <Badge variant="secondary">How It Works</Badge>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">
              From scattered UPI alerts to total clarity
            </h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <Card key={item.step} className="p-6">
                <span className="text-xs font-semibold tracking-wider text-[var(--accent-primary)]">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Analytics Preview */}
      <section id="analytics" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Badge variant="secondary">Analytics & Clarity</Badge>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Understand where every rupee actually goes
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Analyze monthly income trends, expense velocity, payment method
              shares, and your true savings rate across flexible time windows —
              from this week to custom date ranges.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Opening balance + net transactions for accurate Total Balance",
                "Month-over-month spending and savings rate comparisons",
                "Payment method breakdown across UPI, cards, cash, and bank",
                "Instant CSV and SpendWise-branded PDF reports",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[var(--text-secondary)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-success)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">Category Share Preview</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Based on ₹17,500 illustrative monthly spend
                </p>
              </div>
              <TrendingUp className="h-4 w-4 text-[var(--accent-primary)]" />
            </div>
            <div className="mt-5 space-y-3.5">
              {[
                { name: "Food", amt: "₹4,000", pct: 22.9, color: "#8B7CFF" },
                { name: "Shopping", amt: "₹3,000", pct: 17.1, color: "#F4B860" },
                { name: "Other", amt: "₹3,000", pct: 17.1, color: "#9AA3B2" },
                { name: "Education", amt: "₹2,500", pct: 14.3, color: "#5AA9FF" },
                { name: "Transportation", amt: "₹2,000", pct: 11.4, color: "#27C98B" },
                { name: "Bills", amt: "₹2,000", pct: 11.4, color: "#C084FC" },
                { name: "Entertainment", amt: "₹1,000", pct: 5.7, color: "#F16C78" },
              ].map((c) => (
                <div key={c.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      {c.name}
                    </span>
                    <span className="tabular-nums text-[var(--text-secondary)]">
                      {c.amt} • {c.pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${c.pct * 3}%`, backgroundColor: c.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Privacy & Security */}
      <section
        id="security"
        className="border-y border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="p-6">
              <ShieldCheck className="h-6 w-6 text-[var(--status-success)]" />
              <h3 className="mt-4 text-base font-semibold">Row Level Security</h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Every table enforces PostgreSQL RLS policies anchored to{" "}
                <code className="rounded bg-[var(--bg-elevated)] px-1 text-xs">
                  auth.uid()
                </code>
                , preventing cross-user reads or writes at the database layer.
              </p>
            </Card>
            <Card className="p-6">
              <Lock className="h-6 w-6 text-[var(--accent-primary)]" />
              <h3 className="mt-4 text-base font-semibold">Server-Side Auth & Validation</h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Passwords are managed solely by Supabase Auth. Zod schemas validate
                all inputs before persistence, and user IDs are never trusted from the client.
              </p>
            </Card>
            <Card className="p-6">
              <Download className="h-6 w-6 text-[var(--status-warning)]" />
              <h3 className="mt-4 text-base font-semibold">You Own Your Data</h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Export your entire transaction history to CSV or PDF anytime, or clear
                all financial records directly from Settings.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <div className="text-center">
          <Badge variant="secondary">FAQ</Badge>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">
            Frequently asked questions
          </h2>
        </div>
        <div className="mt-10 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q} className="overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left text-sm font-medium transition-colors hover:bg-[var(--bg-elevated)]/40 cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen ? (
                  <div className="border-t border-[var(--border-subtle)] px-5 pb-5 pt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.a}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <Card className="flex flex-col items-center justify-between gap-6 border-[var(--accent-primary)]/30 bg-[var(--bg-secondary)] p-8 text-center sm:flex-row sm:text-left">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Ready to understand your money?
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Create your account or launch the interactive SpendWise workspace now.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button variant="outline" asChild>
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--text-secondary)] sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <SpendWiseLogo size="sm" />
            <span>• Understand your money. Control your future.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-[var(--text-primary)]">
              Login
            </Link>
            <Link href="/signup" className="hover:text-[var(--text-primary)]">
              Sign Up
            </Link>
            <a href="#security" className="hover:text-[var(--text-primary)]">
              Security
            </a>
            <span>© {new Date().getFullYear()} SpendWise</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
