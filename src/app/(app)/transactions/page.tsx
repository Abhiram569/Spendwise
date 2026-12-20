"use client";

import * as React from "react";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useSpendWise } from "@/components/providers/spendwise-provider";
import { TransactionModal } from "@/components/transactions/transaction-modal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ALL_CATEGORIES,
  CATEGORY_COLORS,
  PAYMENT_METHODS,
} from "@/lib/constants";
import { formatCurrency, formatDisplayDate } from "@/lib/format";
import { buildTransactionsCsv, downloadCsv } from "@/lib/reports";
import type { Transaction } from "@/types/domain";

const PAGE_SIZE = 10;

export default function TransactionsPage() {
  const {
    loading,
    preferences,
    transactions,
    deleteTransaction,
    globalSearch,
    setGlobalSearch,
  } = useSpendWise();

  const [typeFilter, setTypeFilter] = React.useState<"all" | "income" | "expense">("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [methodFilter, setMethodFilter] = React.useState<string>("all");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"date" | "amount" | "description">("date");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");
  const [page, setPage] = React.useState(1);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<Transaction | null>(null);
  const [viewingTx, setViewingTx] = React.useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = React.useState<Transaction | null>(null);

  const filtered = React.useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (typeFilter !== "all" && tx.type !== typeFilter) return false;
        if (categoryFilter !== "all" && tx.category !== categoryFilter) return false;
        if (methodFilter !== "all" && tx.payment_method !== methodFilter) return false;
        if (startDate && tx.transaction_date < startDate) return false;
        if (endDate && tx.transaction_date > endDate) return false;
        if (
          q &&
          !`${tx.description} ${tx.category} ${tx.payment_method} ${tx.notes ?? ""}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortBy === "date") {
          cmp = a.transaction_date.localeCompare(b.transaction_date);
        } else if (sortBy === "amount") {
          cmp = a.amount - b.amount;
        } else {
          cmp = a.description.localeCompare(b.description);
        }
        return sortDir === "asc" ? cmp : -cmp;
      });
  }, [
    transactions,
    typeFilter,
    categoryFilter,
    methodFilter,
    startDate,
    endDate,
    globalSearch,
    sortBy,
    sortDir,
  ]);

  React.useEffect(() => {
    setPage(1);
  }, [typeFilter, categoryFilter, methodFilter, startDate, endDate, globalSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const filteredIncome = filtered
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const filteredExpense = filtered
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  const toggleSort = (col: "date" | "amount" | "description") => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("desc");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    try {
      await deleteTransaction(deletingTx.id);
      toast.success("Transaction deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete transaction.");
    } finally {
      setDeletingTx(null);
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.error("No transactions match your filters to export.");
      return;
    }
    const csv = buildTransactionsCsv(filtered, preferences.date_format);
    downloadCsv(csv, `spendwise-transactions-${new Date().toISOString().slice(0, 10)}.csv`);
    toast.success(`Exported ${filtered.length} transactions to CSV.`);
  };

  const clearFilters = () => {
    setTypeFilter("all");
    setCategoryFilter("all");
    setMethodFilter("all");
    setStartDate("");
    setEndDate("");
    setGlobalSearch("");
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Transactions</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {filtered.length} matching • Income{" "}
            <span className="font-medium text-[var(--status-success)]">
              {formatCurrency(filteredIncome, preferences.currency)}
            </span>{" "}
            • Expenses{" "}
            <span className="font-medium text-[var(--status-danger)]">
              {formatCurrency(filteredExpense, preferences.currency)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Filters Card */}
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <Tabs
              value={typeFilter}
              onValueChange={(v) => setTypeFilter(v as "all" | "income" | "expense")}
            >
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="income">Income</TabsTrigger>
                <TabsTrigger value="expense">Expenses</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative flex-1 md:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <Input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search description, category, notes..."
                className="h-9 pl-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <SelectField
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 text-xs"
            >
              <option value="all">All Categories</option>
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SelectField>

            <SelectField
              aria-label="Filter by payment method"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="h-9 text-xs"
            >
              <option value="all">All Payment Methods</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </SelectField>

            <Input
              type="date"
              aria-label="Start date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-9 text-xs"
            />
            <Input
              type="date"
              aria-label="End date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-9 text-xs"
            />
            <Button
              variant="ghost"
              size="sm"
              className="h-9"
              onClick={clearFilters}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {paged.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Wallet}
                title="No transactions found"
                description="Try adjusting your filters or add a new transaction."
                action={
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingTx(null);
                      setModalOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Add Transaction
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 text-[var(--text-secondary)]">
                    <th className="px-4 py-3 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort("description")}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Description
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort("date")}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Date
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium">Method</th>
                    <th className="px-4 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort("amount")}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Amount
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]/60">
                  {paged.map((tx) => (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-[var(--bg-elevated)]/40"
                    >
                      <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                        {tx.description}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={tx.type === "income" ? "success" : "danger"}>
                          {tx.type === "income" ? "Income" : "Expense"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor:
                                CATEGORY_COLORS[tx.category] ?? "#9AA3B2",
                            }}
                          />
                          {tx.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">
                        {formatDisplayDate(tx.transaction_date, preferences.date_format)}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">
                        {tx.payment_method}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold tabular-nums ${
                          tx.type === "income"
                            ? "text-[var(--status-success)]"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatCurrency(tx.amount, preferences.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`View ${tx.description}`}
                            onClick={() => setViewingTx(tx)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Edit ${tx.description}`}
                            onClick={() => {
                              setEditingTx(tx);
                              setModalOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-[var(--status-danger)] hover:text-[var(--status-danger)]"
                            aria-label={`Delete ${tx.description}`}
                            onClick={() => setDeletingTx(tx)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {filtered.length > PAGE_SIZE ? (
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
              <span>
                Showing {(page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </Button>
                <span className="tabular-nums">
                  Page {page} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Add/Edit Modal */}
      <TransactionModal
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditingTx(null);
        }}
        editingTransaction={editingTx}
      />

      {/* Detail Modal */}
      <Dialog open={Boolean(viewingTx)} onOpenChange={(o) => !o && setViewingTx(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{viewingTx?.description}</DialogTitle>
            <DialogDescription>Transaction details</DialogDescription>
          </DialogHeader>
          {viewingTx ? (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
                <span className="text-[var(--text-secondary)]">Amount</span>
                <span
                  className={`font-semibold tabular-nums ${
                    viewingTx.type === "income"
                      ? "text-[var(--status-success)]"
                      : "text-[var(--status-danger)]"
                  }`}
                >
                  {viewingTx.type === "income" ? "+" : "-"}
                  {formatCurrency(viewingTx.amount, preferences.currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Type</span>
                <span className="capitalize">{viewingTx.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Category</span>
                <span>{viewingTx.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Date</span>
                <span>
                  {formatDisplayDate(viewingTx.transaction_date, preferences.date_format)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Payment Method</span>
                <span>{viewingTx.payment_method}</span>
              </div>
              <div className="rounded-xl bg-[var(--bg-secondary)] p-3 text-xs">
                <p className="font-medium text-[var(--text-secondary)]">Notes</p>
                <p className="mt-1 text-[var(--text-primary)]">
                  {viewingTx.notes || "No notes attached."}
                </p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Confirm Delete */}
      <AlertDialog
        open={Boolean(deletingTx)}
        onOpenChange={(o) => !o && setDeletingTx(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete transaction?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove{" "}
              <span className="font-medium text-[var(--text-primary)]">
                {deletingTx?.description}
              </span>{" "}
              and recalculate your balances, budgets, and insights immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleConfirmDelete()}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
