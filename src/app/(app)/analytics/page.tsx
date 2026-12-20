"use client";

import * as React from "react";
import { format } from "date-fns";
import {
  Activity,
  BarChart3,
  CreditCard,
  PiggyBank,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  HorizontalCategoryBarChart,
  MonthlyBarComparisonChart,
  PaymentMethodBarChart,
  SavingsTrendLineChart,
} from "@/components/charts/analytics-charts";
import { CategoryDonutChart } from "@/components/charts/category-donut-chart";
import { useSpendWise } from "@/components/providers/spendwise-provider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { Skeleton } from "@/components/ui/skeleton";
import {
  calculatePeriodSummary,
  filterTransactionsByRange,
  getCategoryBreakdown,
  getPaymentMethodBreakdown,
  getPreviousComparableRange,
  getTrendSeries,
  resolveAnalyticsRange,
} from "@/lib/calculations/finance";
import { formatCurrency, formatPercentage } from "@/lib/format";

type RangePreset =
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "last_6_months"
  | "this_year"
  | "custom";

export default function AnalyticsPage() {
  const { loading, preferences, transactions } = useSpendWise();
  const [preset, setPreset] = React.useState<RangePreset>("last_6_months");
  const [customStart, setCustomStart] = React.useState(
    format(new Date(new Date().getFullYear(), 0, 1), "yyyy-MM-dd"),
  );
  const [customEnd, setCustomEnd] = React.useState(
    format(new Date(), "yyyy-MM-dd"),
  );

  const range = React.useMemo(
    () => resolveAnalyticsRange(preset, customStart, customEnd, new Date()),
    [preset, customStart, customEnd],
  );
  const prevRange = React.useMemo(
    () => getPreviousComparableRange(range),
    [range],
  );

  const summary = React.useMemo(
    () =>
      calculatePeriodSummary(
        transactions,
        preferences.opening_balance,
        range,
        prevRange,
      ),
    [transactions, preferences.opening_balance, range, prevRange],
  );

  const periodTxs = React.useMemo(
    () => filterTransactionsByRange(transactions, range),
    [transactions, range],
  );

  const trendSeries = React.useMemo(
    () =>
      getTrendSeries(
        transactions,
        preset === "this_year" ? "yearly" : "monthly",
        range.end,
      ),
    [transactions, preset, range.end],
  );

  const expenseCategories = React.useMemo(
    () => getCategoryBreakdown(periodTxs, "expense"),
    [periodTxs],
  );

  const paymentMethods = React.useMemo(
    () => getPaymentMethodBreakdown(periodTxs, "expense"),
    [periodTxs],
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Financial Analytics</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {format(range.start, "dd MMM yyyy")} – {format(range.end, "dd MMM yyyy")} •{" "}
            {periodTxs.length} transactions analyzed
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SelectField
            aria-label="Select analytics period"
            value={preset}
            onChange={(e) => setPreset(e.target.value as RangePreset)}
            className="h-9 w-44 text-xs"
          >
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="last_3_months">Last 3 Months</option>
            <option value="last_6_months">Last 6 Months</option>
            <option value="this_year">This Year</option>
            <option value="custom">Custom Range</option>
          </SelectField>
          {preset === "custom" ? (
            <>
              <Input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-9 w-36 text-xs"
              />
              <Input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-9 w-36 text-xs"
              />
            </>
          ) : null}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Income (Period)</span>
            <TrendingUp className="h-4 w-4 text-[var(--status-success)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {formatCurrency(summary.income, preferences.currency)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {formatPercentage(summary.incomeChangePct, true)} vs prior period
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Expenses (Period)</span>
            <TrendingDown className="h-4 w-4 text-[var(--status-danger)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {formatCurrency(summary.expenses, preferences.currency)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {formatPercentage(summary.expenseChangePct, true)} vs prior period
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Savings Rate</span>
            <PiggyBank className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {summary.savingsRate}%
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {formatCurrency(summary.netSavings, preferences.currency)} saved net
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Avg Daily Expense</span>
            <Activity className="h-4 w-4 text-[var(--status-warning)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {formatCurrency(summary.averageDailyExpense, preferences.currency)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Top: {expenseCategories[0]?.category ?? "—"}
          </p>
        </Card>
      </div>

      {periodTxs.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No data for selected range"
          description="Try choosing a wider date range or record transactions to see charts."
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Income vs Expense Comparison</CardTitle>
                <CardDescription>
                  Monthly income and expense totals side by side
                </CardDescription>
              </CardHeader>
              <CardContent>
                <MonthlyBarComparisonChart
                  data={trendSeries}
                  currency={preferences.currency}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Savings Trend</CardTitle>
                <CardDescription>
                  Net monthly cash retained after expenses
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SavingsTrendLineChart
                  data={trendSeries}
                  currency={preferences.currency}
                />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Highest Spending Categories</CardTitle>
                <CardDescription>
                  Ranked breakdown of expenses for the selected window
                </CardDescription>
              </CardHeader>
              <CardContent>
                <HorizontalCategoryBarChart
                  data={expenseCategories}
                  currency={preferences.currency}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Expense Share</CardTitle>
                <CardDescription>Category percentages</CardDescription>
              </CardHeader>
              <CardContent>
                <CategoryDonutChart
                  data={expenseCategories}
                  currency={preferences.currency}
                />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[var(--status-success)]" />
                <CardTitle>Payment Method Breakdown</CardTitle>
              </div>
              <CardDescription>
                Expense distribution across UPI, cards, cash, and bank transfers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PaymentMethodBarChart
                data={paymentMethods}
                currency={preferences.currency}
              />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
