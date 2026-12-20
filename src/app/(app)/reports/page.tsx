"use client";

import * as React from "react";
import { endOfMonth, endOfYear, format, startOfMonth, startOfYear, subMonths } from "date-fns";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Skeleton } from "@/components/ui/skeleton";
import {
  calculateBudgetUtilizations,
  filterTransactionsByRange,
  getCategoryBreakdown,
} from "@/lib/calculations/finance";
import { formatCurrency, formatDisplayDate } from "@/lib/format";
import {
  buildTransactionsCsv,
  downloadCsv,
  generateReportPdf,
  type ReportType,
} from "@/lib/reports";

const REPORT_TYPES: {
  value: ReportType;
  title: string;
  description: string;
}[] = [
  {
    value: "monthly_expense",
    title: "Monthly Expense Report",
    description: "Detailed outgoing spending and category totals for the period.",
  },
  {
    value: "monthly_income",
    title: "Monthly Income Report",
    description: "All income inflows broken down by source category.",
  },
  {
    value: "category_breakdown",
    title: "Category-Wise Report",
    description: "Combined transactions grouped by expense category shares.",
  },
  {
    value: "yearly_summary",
    title: "Yearly Financial Summary",
    description: "Full-year income, expense, and net savings overview.",
  },
  {
    value: "budget_performance",
    title: "Budget Performance Report",
    description: "Allocated caps vs actual spent, remaining, and threshold status.",
  },
];

export default function ReportsPage() {
  const { loading, profile, preferences, transactions, budgets } = useSpendWise();
  const [reportType, setReportType] = React.useState<ReportType>("monthly_expense");
  const [periodPreset, setPeriodPreset] = React.useState<
    "this_month" | "last_month" | "this_year" | "custom"
  >("this_month");
  const [customStart, setCustomStart] = React.useState(
    format(startOfMonth(new Date()), "yyyy-MM-dd"),
  );
  const [customEnd, setCustomEnd] = React.useState(
    format(endOfMonth(new Date()), "yyyy-MM-dd"),
  );
  const [exportingPdf, setExportingPdf] = React.useState(false);

  const range = React.useMemo(() => {
    const now = new Date();
    if (reportType === "yearly_summary" || periodPreset === "this_year") {
      return { start: startOfYear(now), end: endOfYear(now) };
    }
    if (periodPreset === "last_month") {
      const m = subMonths(now, 1);
      return { start: startOfMonth(m), end: endOfMonth(m) };
    }
    if (periodPreset === "custom") {
      return { start: new Date(customStart), end: new Date(customEnd) };
    }
    return { start: startOfMonth(now), end: endOfMonth(now) };
  }, [reportType, periodPreset, customStart, customEnd]);

  const periodLabel = `${format(range.start, "dd MMM yyyy")} – ${format(range.end, "dd MMM yyyy")}`;
  const selectedMeta =
    REPORT_TYPES.find((r) => r.value === reportType) ?? REPORT_TYPES[0]!;

  const filteredTxs = React.useMemo(
    () =>
      filterTransactionsByRange(transactions, range).sort((a, b) =>
        b.transaction_date.localeCompare(a.transaction_date),
      ),
    [transactions, range],
  );

  const reportTxs = React.useMemo(() => {
    if (reportType === "monthly_expense") {
      return filteredTxs.filter((t) => t.type === "expense");
    }
    if (reportType === "monthly_income") {
      return filteredTxs.filter((t) => t.type === "income");
    }
    return filteredTxs;
  }, [filteredTxs, reportType]);

  const totalIncome = filteredTxs
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenses = filteredTxs
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);
  const netSavings = totalIncome - totalExpenses;

  const categoryRows = React.useMemo(
    () =>
      getCategoryBreakdown(
        filteredTxs,
        reportType === "monthly_income" ? "income" : "expense",
      ),
    [filteredTxs, reportType],
  );

  const budgetRows = React.useMemo(
    () => calculateBudgetUtilizations(budgets, transactions),
    [budgets, transactions],
  );

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(reportTxs, preferences.date_format);
    const slug = selectedMeta.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    downloadCsv(csv, `spendwise-${slug}.csv`);
    toast.success(`Exported ${reportTxs.length} rows to CSV.`);
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await generateReportPdf({
        reportType,
        title: selectedMeta.title,
        periodLabel,
        startDate: range.start,
        endDate: range.end,
        transactions,
        budgets,
        currency: preferences.currency,
        dateFormat: preferences.date_format,
        userName: profile?.full_name ?? "SpendWise User",
      });
      toast.success("PDF report downloaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setExportingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Reports &amp; Exports</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Generate branded PDF summaries and formula-safe CSV exports strictly from your account records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <FileSpreadsheet className="h-4 w-4" />
            Export CSV
          </Button>
          <Button size="sm" onClick={() => void handleExportPdf()} disabled={exportingPdf}>
            {exportingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Download PDF
          </Button>
        </div>
      </div>

      {/* Report Configuration */}
      <Card>
        <CardContent className="grid gap-4 p-5 md:grid-cols-4">
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="rep-type">Report Type</Label>
            <SelectField
              id="rep-type"
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportType)}
            >
              {REPORT_TYPES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.title}
                </option>
              ))}
            </SelectField>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {selectedMeta.description}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rep-period">Period</Label>
            <SelectField
              id="rep-period"
              value={reportType === "yearly_summary" ? "this_year" : periodPreset}
              disabled={reportType === "yearly_summary"}
              onChange={(e) =>
                setPeriodPreset(
                  e.target.value as "this_month" | "last_month" | "this_year" | "custom",
                )
              }
            >
              <option value="this_month">This Month</option>
              <option value="last_month">Last Month</option>
              <option value="this_year">This Year</option>
              <option value="custom">Custom Range</option>
            </SelectField>
          </div>

          <div className="flex items-end">
            <Badge variant="secondary" className="h-10 w-full justify-center rounded-xl text-xs">
              <FileText className="h-3.5 w-3.5" />
              {periodLabel}
            </Badge>
          </div>

          {periodPreset === "custom" && reportType !== "yearly_summary" ? (
            <div className="grid grid-cols-2 gap-3 md:col-span-2">
              <div className="space-y-1.5">
                <Label htmlFor="rep-start">Start Date</Label>
                <Input
                  id="rep-start"
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rep-end">End Date</Label>
                <Input
                  id="rep-end"
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                />
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Live Preview */}
      <Card>
        <CardHeader className="border-b border-[var(--border-subtle)] pb-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <CardTitle>{selectedMeta.title}</CardTitle>
              <CardDescription>
                Account: {profile?.full_name} • Period: {periodLabel}
              </CardDescription>
            </div>
            <Badge>{preferences.currency}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-[var(--bg-secondary)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">Total Income</p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--status-success)]">
                {formatCurrency(totalIncome, preferences.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-secondary)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">Total Expenses</p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--status-danger)]">
                {formatCurrency(totalExpenses, preferences.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-secondary)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">Net Savings</p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--accent-primary)]">
                {formatCurrency(netSavings, preferences.currency)}
              </p>
            </div>
          </div>

          {reportType === "budget_performance" ? (
            <div className="overflow-x-auto">
              <h3 className="mb-2 text-sm font-semibold">Budget Performance</h3>
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    <th className="py-2 font-medium">Budget</th>
                    <th className="py-2 font-medium">Category</th>
                    <th className="py-2 text-right font-medium">Allocated</th>
                    <th className="py-2 text-right font-medium">Spent</th>
                    <th className="py-2 text-right font-medium">Remaining</th>
                    <th className="py-2 text-right font-medium">Used</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]/60">
                  {budgetRows.map((u) => (
                    <tr key={u.budget.id}>
                      <td className="py-2.5 font-medium">{u.budget.name}</td>
                      <td className="py-2.5 text-[var(--text-secondary)]">
                        {u.budget.category}
                      </td>
                      <td className="py-2.5 text-right tabular-nums">
                        {formatCurrency(u.budget.amount, preferences.currency)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums">
                        {formatCurrency(u.spent, preferences.currency)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums">
                        {formatCurrency(u.remaining, preferences.currency)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{u.percentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <h3 className="mb-2 text-sm font-semibold">
                {reportType === "monthly_income"
                  ? "Income by Category"
                  : "Expense by Category"}
              </h3>
              <table className="w-full min-w-[440px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    <th className="py-2 font-medium">Category</th>
                    <th className="py-2 text-right font-medium">Transactions</th>
                    <th className="py-2 text-right font-medium">Amount</th>
                    <th className="py-2 text-right font-medium">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]/60">
                  {categoryRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-6 text-center text-[var(--text-secondary)]"
                      >
                        No entries for this period.
                      </td>
                    </tr>
                  ) : (
                    categoryRows.map((c) => (
                      <tr key={c.category}>
                        <td className="py-2.5 font-medium">{c.category}</td>
                        <td className="py-2.5 text-right tabular-nums text-[var(--text-secondary)]">
                          {c.count}
                        </td>
                        <td className="py-2.5 text-right tabular-nums font-medium">
                          {formatCurrency(c.amount, preferences.currency)}
                        </td>
                        <td className="py-2.5 text-right tabular-nums text-[var(--text-secondary)]">
                          {c.percentage}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="overflow-x-auto">
            <h3 className="mb-2 text-sm font-semibold">
              Included Transactions ({reportTxs.length})
            </h3>
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <th className="py-2 font-medium">Date</th>
                  <th className="py-2 font-medium">Description</th>
                  <th className="py-2 font-medium">Category</th>
                  <th className="py-2 font-medium">Method</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]/60">
                {reportTxs.slice(0, 20).map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 text-[var(--text-secondary)]">
                      {formatDisplayDate(tx.transaction_date, preferences.date_format)}
                    </td>
                    <td className="py-2 font-medium">{tx.description}</td>
                    <td className="py-2 text-[var(--text-secondary)]">{tx.category}</td>
                    <td className="py-2 text-[var(--text-secondary)]">
                      {tx.payment_method}
                    </td>
                    <td
                      className={`py-2 text-right font-semibold tabular-nums ${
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
            {reportTxs.length > 20 ? (
              <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
                Showing first 20 rows in preview. Export CSV or PDF for all{" "}
                {reportTxs.length} rows.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
