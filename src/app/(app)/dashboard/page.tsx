"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Lightbulb,
  PiggyBank,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { CategoryDonutChart } from "@/components/charts/category-donut-chart";
import { IncomeExpenseChart } from "@/components/charts/income-expense-chart";
import { useSpendWise } from "@/components/providers/spendwise-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  calculateDeduplicatedBudgetTotalSpent,
  calculatePeriodSummary,
  filterTransactionsByRange,
  generateDeterministicInsights,
  getCategoryBreakdown,
  getMonthRanges,
  getTrendSeries,
  rangesOverlap,
} from "@/lib/calculations/finance";
import { CATEGORY_COLORS } from "@/lib/constants";
import {
  formatCurrency,
  formatDisplayDate,
  formatPercentage,
} from "@/lib/format";

export default function DashboardPage() {
  const {
    loading,
    error,
    profile,
    preferences,
    transactions,
    budgets,
    savingsGoals,
    setIsQuickAddOpen,
    refresh,
  } = useSpendWise();

  const [chartView, setChartView] = React.useState<"weekly" | "monthly" | "yearly">(
    "monthly",
  );

  const { current, previous } = React.useMemo(() => getMonthRanges(new Date()), []);

  const summary = React.useMemo(
    () =>
      calculatePeriodSummary(
        transactions,
        preferences.opening_balance,
        current,
        previous,
      ),
    [transactions, preferences.opening_balance, current, previous],
  );

  const trendData = React.useMemo(
    () => getTrendSeries(transactions, chartView, new Date()),
    [transactions, chartView],
  );

  const currentMonthTxs = React.useMemo(
    () => filterTransactionsByRange(transactions, current),
    [transactions, current],
  );

  const categoryBreakdown = React.useMemo(
    () => getCategoryBreakdown(currentMonthTxs, "expense"),
    [currentMonthTxs],
  );

  const recentTransactions = React.useMemo(
    () => transactions.slice(0, 7),
    [transactions],
  );

  const activeBudgets = React.useMemo(() => {
    const startIso = format(current.start, "yyyy-MM-dd");
    const endIso = format(current.end, "yyyy-MM-dd");
    return budgets.filter((b) =>
      rangesOverlap(b.start_date, b.end_date, startIso, endIso),
    );
  }, [budgets, current]);

  const budgetOverview = React.useMemo(
    () => calculateDeduplicatedBudgetTotalSpent(activeBudgets, transactions),
    [activeBudgets, transactions],
  );

  const insights = React.useMemo(
    () =>
      generateDeterministicInsights(
        transactions,
        budgets,
        savingsGoals,
        preferences.currency,
        new Date(),
      ),
    [transactions, budgets, savingsGoals, preferences.currency],
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 w-full rounded-2xl lg:col-span-2" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-72 w-full rounded-2xl lg:col-span-2" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Could not load dashboard data"
        description={error}
        action={
          <Button onClick={() => void refresh()} variant="secondary">
            Retry
          </Button>
        }
      />
    );
  }

  const budgetBarColor =
    budgetOverview.percentage >= 90
      ? "bg-[var(--status-danger)]"
      : budgetOverview.percentage >= 70
        ? "bg-[var(--status-warning)]"
        : "bg-[var(--status-success)]";

  const summaryCards = [
    {
      title: "Total Balance",
      value: formatCurrency(summary.totalBalance, preferences.currency),
      subtitle: `Opening ${formatCurrency(preferences.opening_balance, preferences.currency)} + net transactions`,
      change: summary.balanceChangePct,
      positiveIsGood: true,
      icon: Wallet,
      iconBg: "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]",
      accentColor: "#8B7CFF",
    },
    {
      title: "Total Income",
      value: formatCurrency(summary.income, preferences.currency),
      subtitle: `vs ${formatCurrency(summary.previousIncome, preferences.currency)} last month`,
      change: summary.incomeChangePct,
      positiveIsGood: true,
      icon: TrendingUp,
      iconBg: "bg-[var(--status-success)]/15 text-[var(--status-success)]",
      accentColor: "#27C98B",
    },
    {
      title: "Total Expenses",
      value: formatCurrency(summary.expenses, preferences.currency),
      subtitle: `vs ${formatCurrency(summary.previousExpenses, preferences.currency)} last month`,
      change: summary.expenseChangePct,
      positiveIsGood: false,
      icon: TrendingDown,
      iconBg: "bg-[var(--status-danger)]/15 text-[var(--status-danger)]",
      accentColor: "#F16C78",
    },
    {
      title: "Net Savings",
      value: formatCurrency(summary.netSavings, preferences.currency),
      subtitle: `${summary.savingsRate}% savings rate this month`,
      change: summary.savingsChangePct,
      positiveIsGood: true,
      icon: PiggyBank,
      iconBg: "bg-[var(--status-warning)]/15 text-[var(--status-warning)]",
      accentColor: "#F4B860",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Welcome back, {profile?.full_name?.split(" ")[0] ?? "there"}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Financial snapshot for {format(current.start, "MMMM yyyy")} •{" "}
            {summary.transactionCount} transaction{summary.transactionCount === 1 ? "" : "s"} recorded this month
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/reports">Export Report</Link>
          </Button>
          <Button size="sm" onClick={() => setIsQuickAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* A. Financial Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const isGood = card.positiveIsGood ? card.change >= 0 : card.change <= 0;
          const ArrowIcon = card.change >= 0 ? ArrowUpRight : ArrowDownRight;
          return (
            <Card
              key={card.title}
              className="relative overflow-hidden transition-colors hover:border-[var(--accent-primary)]/40"
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      {card.title}
                    </p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
                      {card.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}
                  >
                    <card.icon className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold ${
                      isGood
                        ? "bg-[var(--status-success)]/12 text-[var(--status-success)]"
                        : "bg-[var(--status-danger)]/12 text-[var(--status-danger)]"
                    }`}
                  >
                    <ArrowIcon className="h-3 w-3" />
                    {formatPercentage(card.change, true)}
                  </span>
                  <span className="truncate text-[var(--text-secondary)]">
                    {card.subtitle}
                  </span>
                </div>
              </CardContent>
              <div
                aria-hidden="true"
                className="h-0.5 w-full opacity-60"
                style={{ backgroundColor: card.accentColor }}
              />
            </Card>
          );
        })}
      </div>

      {/* B & C. Charts Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Income vs Expenses</CardTitle>
              <CardDescription>
                Cash flow and net savings computed directly from your records
              </CardDescription>
            </div>
            <Tabs
              value={chartView}
              onValueChange={(v) =>
                setChartView(v as "weekly" | "monthly" | "yearly")
              }
            >
              <TabsList>
                <TabsTrigger value="weekly">Weekly</TabsTrigger>
                <TabsTrigger value="monthly">Monthly</TabsTrigger>
                <TabsTrigger value="yearly">Yearly</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="No cash flow data yet"
                description="Add your first income or expense transaction to visualize trends."
                action={
                  <Button size="sm" onClick={() => setIsQuickAddOpen(true)}>
                    Add Transaction
                  </Button>
                }
              />
            ) : (
              <IncomeExpenseChart
                data={trendData}
                currency={preferences.currency}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expense Breakdown</CardTitle>
            <CardDescription>
              {format(current.start, "MMMM yyyy")} category totals &amp; share
            </CardDescription>
          </CardHeader>
          <CardContent>
            {categoryBreakdown.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title="No expenses this month"
                description="Once you log expenses this month, category shares appear here."
              />
            ) : (
              <CategoryDonutChart
                data={categoryBreakdown}
                currency={preferences.currency}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* D, E, F. Recent Transactions + Budget Overview + Financial Insights */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent Transactions */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest recorded entries across all accounts</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/transactions">
                View All
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title="No transactions recorded"
                description="Start tracking by adding your first income or expense."
                action={
                  <Button size="sm" onClick={() => setIsQuickAddOpen(true)}>
                    Add Transaction
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                      <th className="pb-2.5 font-medium">Description</th>
                      <th className="pb-2.5 font-medium">Category</th>
                      <th className="pb-2.5 font-medium">Date</th>
                      <th className="pb-2.5 font-medium">Method</th>
                      <th className="pb-2.5 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]/60">
                    {recentTransactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className="transition-colors hover:bg-[var(--bg-elevated)]/40"
                      >
                        <td className="py-3 pr-3 font-medium text-[var(--text-primary)]">
                          {tx.description}
                        </td>
                        <td className="py-3 pr-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px]">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor:
                                  CATEGORY_COLORS[tx.category] ?? "#9AA3B2",
                              }}
                            />
                            {tx.category}
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-[var(--text-secondary)]">
                          {formatDisplayDate(tx.transaction_date, preferences.date_format)}
                        </td>
                        <td className="py-3 pr-3 text-[var(--text-secondary)]">
                          {tx.payment_method}
                        </td>
                        <td
                          className={`py-3 text-right font-semibold tabular-nums ${
                            tx.type === "income"
                              ? "text-[var(--status-success)]"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {tx.type === "income" ? "+" : "-"}
                          {formatCurrency(tx.amount, preferences.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right column: Budget Overview + Financial Insights */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <div>
                <CardTitle>Budget Overview</CardTitle>
                <CardDescription>Deduplicated monthly progress</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/budgets">Manage</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {activeBudgets.length === 0 ? (
                <div className="py-4 text-center">
                  <p className="text-xs text-[var(--text-secondary)]">
                    No active budgets for this month.
                  </p>
                  <Button variant="outline" size="sm" className="mt-3" asChild>
                    <Link href="/budgets">Create Budget</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Spent of {formatCurrency(budgetOverview.totalBudgeted, preferences.currency)}
                      </p>
                      <p className="text-xl font-semibold tabular-nums">
                        {formatCurrency(budgetOverview.totalSpent, preferences.currency)}
                      </p>
                    </div>
                    <Badge
                      variant={
                        budgetOverview.percentage >= 90
                          ? "danger"
                          : budgetOverview.percentage >= 70
                            ? "warning"
                            : "success"
                      }
                    >
                      {budgetOverview.percentage}% used
                    </Badge>
                  </div>
                  <Progress
                    value={Math.min(100, budgetOverview.percentage)}
                    indicatorClassName={budgetBarColor}
                  />
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>Remaining</span>
                    <span
                      className={`font-medium tabular-nums ${
                        budgetOverview.remaining < 0
                          ? "text-[var(--status-danger)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {formatCurrency(budgetOverview.remaining, preferences.currency)}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-[var(--accent-primary)]" />
                <CardTitle>Financial Insights</CardTitle>
              </div>
              <CardDescription>
                Rule-based highlights calculated from your actual records
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {insights.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
                  Insufficient data for insights yet. Add transactions over this
                  month and last month to generate comparisons.
                </p>
              ) : (
                insights.map((insight) => (
                  <div
                    key={insight.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 p-3"
                  >
                    <p
                      className={`text-xs font-semibold ${
                        insight.tone === "positive"
                          ? "text-[var(--status-success)]"
                          : insight.tone === "warning"
                            ? "text-[var(--status-warning)]"
                            : insight.tone === "danger"
                              ? "text-[var(--status-danger)]"
                              : "text-[var(--text-primary)]"
                      }`}
                    >
                      {insight.title}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {insight.description}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
