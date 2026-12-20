"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { endOfMonth, format, startOfMonth } from "date-fns";
import { useForm } from "react-hook-form";
import {
  AlertTriangle,
  BarChart3,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useSpendWise } from "@/components/providers/spendwise-provider";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { SelectField } from "@/components/ui/select-field";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  calculateBudgetUtilizations,
  calculateDeduplicatedBudgetTotalSpent,
} from "@/lib/calculations/finance";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { formatCurrency, formatDisplayDate } from "@/lib/format";
import { budgetSchema, type BudgetInput } from "@/lib/validation/schemas";
import type { Budget } from "@/types/domain";

export default function BudgetsPage() {
  const {
    loading,
    preferences,
    budgets,
    transactions,
    addBudget,
    updateBudget,
    deleteBudget,
  } = useSpendWise();

  const [tab, setTab] = React.useState<"active" | "historical">("active");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Budget | null>(null);
  const [deleting, setDeleting] = React.useState<Budget | null>(null);

  const todayIso = format(new Date(), "yyyy-MM-dd");
  const defaultStart = format(startOfMonth(new Date()), "yyyy-MM-dd");
  const defaultEnd = format(endOfMonth(new Date()), "yyyy-MM-dd");

  const utilizations = React.useMemo(
    () => calculateBudgetUtilizations(budgets, transactions),
    [budgets, transactions],
  );

  const activeItems = utilizations.filter((u) => u.budget.end_date >= todayIso);
  const historicalItems = utilizations.filter((u) => u.budget.end_date < todayIso);
  const visibleItems = tab === "active" ? activeItems : historicalItems;

  const activeSummary = React.useMemo(
    () =>
      calculateDeduplicatedBudgetTotalSpent(
        activeItems.map((u) => u.budget),
        transactions,
      ),
    [activeItems, transactions],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BudgetInput>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      name: "",
      category: "Food",
      amount: undefined as unknown as number,
      start_date: defaultStart,
      end_date: defaultEnd,
      alert_threshold: 80,
      warning_threshold: 70,
      critical_threshold: 90,
    },
  });

  React.useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      reset({
        name: editing.name,
        category: editing.category,
        amount: editing.amount,
        start_date: editing.start_date,
        end_date: editing.end_date,
        alert_threshold: editing.alert_threshold,
        warning_threshold: editing.warning_threshold,
        critical_threshold: editing.critical_threshold,
      });
    } else {
      reset({
        name: "",
        category: "Food",
        amount: undefined as unknown as number,
        start_date: defaultStart,
        end_date: defaultEnd,
        alert_threshold: 80,
        warning_threshold: 70,
        critical_threshold: 90,
      });
    }
  }, [modalOpen, editing, reset, defaultStart, defaultEnd]);

  const onSubmit = async (values: BudgetInput) => {
    try {
      if (editing) {
        await updateBudget(editing.id, values);
        toast.success("Budget updated.");
      } else {
        await addBudget(values);
        toast.success("Budget created.");
      }
      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save budget.");
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteBudget(deleting.id);
      toast.success("Budget deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete budget.");
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Budget Management</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Set category caps with configurable warning and critical thresholds.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Create Budget
        </Button>
      </div>

      {/* Deduplicated Active Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-[var(--text-secondary)]">Total Allocated</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">
            {formatCurrency(activeSummary.totalBudgeted, preferences.currency)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[var(--text-secondary)]">
            Spent (Deduplicated)
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">
            {formatCurrency(activeSummary.totalSpent, preferences.currency)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[var(--text-secondary)]">Remaining</p>
          <p
            className={`mt-1.5 text-2xl font-semibold tabular-nums ${
              activeSummary.remaining < 0
                ? "text-[var(--status-danger)]"
                : "text-[var(--status-success)]"
            }`}
          >
            {formatCurrency(activeSummary.remaining, preferences.currency)}
          </p>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as "active" | "historical")}>
        <TabsList>
          <TabsTrigger value="active">Active ({activeItems.length})</TabsTrigger>
          <TabsTrigger value="historical">
            Historical ({historicalItems.length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {visibleItems.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title={tab === "active" ? "No active budgets" : "No historical budgets"}
          description={
            tab === "active"
              ? "Create a monthly budget for Food, Transportation, or Shopping to track utilization."
              : "Completed past-period budgets will appear here automatically."
          }
          action={
            tab === "active" ? (
              <Button
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Create Budget
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((u) => {
            const barClass =
              u.status === "critical"
                ? "bg-[var(--status-danger)]"
                : u.status === "warning"
                  ? "bg-[var(--status-warning)]"
                  : "bg-[var(--status-success)]";
            const badgeVariant =
              u.status === "critical"
                ? "danger"
                : u.status === "warning"
                  ? "warning"
                  : "success";

            return (
              <Card key={u.budget.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                  <div className="min-w-0">
                    <CardTitle className="truncate">{u.budget.name}</CardTitle>
                    <CardDescription>
                      {u.budget.category} •{" "}
                      {formatDisplayDate(u.budget.start_date, preferences.date_format)} –{" "}
                      {formatDisplayDate(u.budget.end_date, preferences.date_format)}
                    </CardDescription>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Edit ${u.budget.name}`}
                      onClick={() => {
                        setEditing(u.budget);
                        setModalOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-[var(--status-danger)]"
                      aria-label={`Delete ${u.budget.name}`}
                      onClick={() => setDeleting(u.budget)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-[11px] text-[var(--text-secondary)]">Spent</p>
                      <p className="text-xl font-semibold tabular-nums">
                        {formatCurrency(u.spent, preferences.currency)}
                      </p>
                    </div>
                    <Badge variant={badgeVariant}>{u.percentage}%</Badge>
                  </div>

                  <Progress
                    value={Math.min(100, u.percentage)}
                    indicatorClassName={barClass}
                  />

                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>
                      Cap: {formatCurrency(u.budget.amount, preferences.currency)}
                    </span>
                    <span
                      className={
                        u.remaining < 0
                          ? "font-medium text-[var(--status-danger)] tabular-nums"
                          : "font-medium text-[var(--text-primary)] tabular-nums"
                      }
                    >
                      {u.remaining < 0
                        ? `Over by ${formatCurrency(Math.abs(u.remaining), preferences.currency)}`
                        : `${formatCurrency(u.remaining, preferences.currency)} left`}
                    </span>
                  </div>

                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Thresholds: warn {u.budget.warning_threshold}% • alert{" "}
                    {u.budget.alert_threshold}% • red {u.budget.critical_threshold}%
                  </p>

                  {u.overlappingBudgetIds.length > 0 ? (
                    <div className="flex items-start gap-1.5 rounded-xl bg-[var(--status-warning)]/10 p-2 text-[11px] text-[var(--status-warning)]">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        Overlaps another {u.budget.category} budget. Summary totals
                        deduplicate transactions to avoid double-counting.
                      </span>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Budget" : "Create Budget"}</DialogTitle>
            <DialogDescription>
              Configure spending limit, date window, and alert thresholds.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="b-name">Budget Name</Label>
              <Input
                id="b-name"
                placeholder="e.g., Monthly Food Budget"
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-xs text-[var(--status-danger)]">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="b-cat">Category</Label>
                <SelectField id="b-cat" {...register("category")}>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="b-amt">Budget Amount</Label>
                <Input
                  id="b-amt"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="5000"
                  {...register("amount", { valueAsNumber: true })}
                />
                {errors.amount ? (
                  <p className="text-xs text-[var(--status-danger)]">
                    {errors.amount.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="b-start">Start Date</Label>
                <Input id="b-start" type="date" {...register("start_date")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="b-end">End Date</Label>
                <Input id="b-end" type="date" {...register("end_date")} />
                {errors.end_date ? (
                  <p className="text-xs text-[var(--status-danger)]">
                    {errors.end_date.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="b-warn">Amber (%)</Label>
                <Input id="b-warn" type="number" min="1" max="100" {...register("warning_threshold", { valueAsNumber: true })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="b-alert">Alert (%)</Label>
                <Input id="b-alert" type="number" min="1" max="100" {...register("alert_threshold", { valueAsNumber: true })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="b-crit">Red (%)</Label>
                <Input id="b-crit" type="number" min="1" max="100" {...register("critical_threshold", { valueAsNumber: true })} />
              </div>
            </div>
            {errors.warning_threshold ? (
              <p className="text-xs text-[var(--status-danger)]">
                {errors.warning_threshold.message}
              </p>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {editing ? "Save Changes" : "Create Budget"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete budget?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes <strong>{deleting?.name}</strong> without affecting your
              recorded transactions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
