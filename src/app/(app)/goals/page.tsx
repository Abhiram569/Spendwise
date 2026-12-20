"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Car,
  GraduationCap,
  Home,
  Laptop,
  Loader2,
  Pencil,
  PiggyBank,
  Plane,
  Plus,
  Shield,
  Smartphone,
  Target,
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
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { SelectField } from "@/components/ui/select-field";
import { Skeleton } from "@/components/ui/skeleton";
import { GOAL_ICONS, PAYMENT_METHODS } from "@/lib/constants";
import { formatCurrency, formatDisplayDate, toISODate } from "@/lib/format";
import {
  goalContributionSchema,
  savingsGoalSchema,
  type GoalContributionInput,
  type SavingsGoalInput,
} from "@/lib/validation/schemas";
import type { SavingsGoal } from "@/types/domain";

const ICON_MAP = {
  laptop: Laptop,
  plane: Plane,
  shield: Shield,
  home: Home,
  "graduation-cap": GraduationCap,
  car: Car,
  smartphone: Smartphone,
  target: Target,
} as const;

export default function GoalsPage() {
  const {
    loading,
    preferences,
    savingsGoals,
    goalContributions,
    addGoal,
    updateGoal,
    deleteGoal,
    addGoalContribution,
  } = useSpendWise();

  const [goalModalOpen, setGoalModalOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] = React.useState<SavingsGoal | null>(null);
  const [deletingGoal, setDeletingGoal] = React.useState<SavingsGoal | null>(null);
  const [contribGoal, setContribGoal] = React.useState<SavingsGoal | null>(null);

  const totalTarget = savingsGoals.reduce((s, g) => s + g.target_amount, 0);
  const totalSaved = savingsGoals.reduce((s, g) => s + g.current_amount, 0);
  const overallPct =
    totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 1000) / 10 : 0;

  const goalForm = useForm<SavingsGoalInput>({
    resolver: zodResolver(savingsGoalSchema),
    defaultValues: {
      name: "",
      target_amount: undefined as unknown as number,
      current_amount: 0,
      target_date: "",
      description: "",
      icon: "target",
    },
  });

  const contribForm = useForm<GoalContributionInput>({
    resolver: zodResolver(goalContributionSchema),
    defaultValues: {
      goal_id: "",
      amount: undefined as unknown as number,
      contribution_date: toISODate(new Date()),
      note: "",
      record_as_expense: false,
      payment_method: "Bank Transfer",
    },
  });

  React.useEffect(() => {
    if (!goalModalOpen) return;
    if (editingGoal) {
      goalForm.reset({
        name: editingGoal.name,
        target_amount: editingGoal.target_amount,
        current_amount: editingGoal.current_amount,
        target_date: editingGoal.target_date ?? "",
        description: editingGoal.description ?? "",
        icon: editingGoal.icon || "target",
      });
    } else {
      goalForm.reset({
        name: "",
        target_amount: undefined as unknown as number,
        current_amount: 0,
        target_date: "",
        description: "",
        icon: "target",
      });
    }
  }, [goalModalOpen, editingGoal, goalForm]);

  React.useEffect(() => {
    if (!contribGoal) return;
    contribForm.reset({
      goal_id: contribGoal.id,
      amount: undefined as unknown as number,
      contribution_date: toISODate(new Date()),
      note: "",
      record_as_expense: false,
      payment_method: "Bank Transfer",
    });
  }, [contribGoal, contribForm]);

  const onSaveGoal = async (values: SavingsGoalInput) => {
    try {
      if (editingGoal) {
        await updateGoal(editingGoal.id, values);
        toast.success("Savings goal updated.");
      } else {
        await addGoal(values);
        toast.success("Savings goal created.");
      }
      setGoalModalOpen(false);
      setEditingGoal(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save goal.");
    }
  };

  const onAddContribution = async (values: GoalContributionInput) => {
    try {
      await addGoalContribution(values);
      toast.success(
        values.record_as_expense
          ? "Contribution added and corresponding expense recorded."
          : "Contribution added to savings goal.",
      );
      setContribGoal(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add contribution.");
    }
  };

  const handleDelete = async () => {
    if (!deletingGoal) return;
    try {
      await deleteGoal(deletingGoal.id);
      toast.success("Savings goal deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete goal.");
    } finally {
      setDeletingGoal(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Savings Goals</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Track milestones without automatically double-counting contributions as expenses.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditingGoal(null);
            setGoalModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Goal
        </Button>
      </div>

      {/* Overview cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-[var(--text-secondary)]">Total Saved</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[var(--status-success)]">
            {formatCurrency(totalSaved, preferences.currency)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[var(--text-secondary)]">Combined Target</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">
            {formatCurrency(totalTarget, preferences.currency)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[var(--text-secondary)]">Overall Progress</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">
            {overallPct}%
          </p>
        </Card>
      </div>

      {savingsGoals.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="No savings goals yet"
          description="Set a target like buying a laptop, building an emergency fund, or planning a trip."
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditingGoal(null);
                setGoalModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Create Your First Goal
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {savingsGoals.map((goal) => {
            const Icon =
              ICON_MAP[goal.icon as keyof typeof ICON_MAP] ?? Target;
            const pct =
              goal.target_amount > 0
                ? Math.min(
                    100,
                    Math.round((goal.current_amount / goal.target_amount) * 1000) / 10,
                  )
                : 0;
            const remaining = Math.max(0, goal.target_amount - goal.current_amount);
            const completed = goal.current_amount >= goal.target_amount;
            const recentContribs = goalContributions
              .filter((c) => c.goal_id === goal.id)
              .slice(0, 2);

            return (
              <Card key={goal.id} className="flex flex-col">
                <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="truncate">{goal.name}</CardTitle>
                      <CardDescription>
                        {goal.target_date
                          ? `Target ${formatDisplayDate(goal.target_date, preferences.date_format)}`
                          : "No target date"}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Edit ${goal.name}`}
                      onClick={() => {
                        setEditingGoal(goal);
                        setGoalModalOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-[var(--status-danger)]"
                      aria-label={`Delete ${goal.name}`}
                      onClick={() => setDeletingGoal(goal)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col space-y-3">
                  {goal.description ? (
                    <p className="text-xs text-[var(--text-secondary)]">
                      {goal.description}
                    </p>
                  ) : null}

                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-[11px] text-[var(--text-secondary)]">Saved</p>
                      <p className="text-xl font-semibold tabular-nums">
                        {formatCurrency(goal.current_amount, preferences.currency)}
                      </p>
                    </div>
                    <Badge variant={completed ? "success" : "default"}>
                      {completed ? "Achieved" : `${pct}%`}
                    </Badge>
                  </div>

                  <Progress
                    value={pct}
                    indicatorClassName={
                      completed
                        ? "bg-[var(--status-success)]"
                        : "bg-[var(--accent-primary)]"
                    }
                  />

                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>
                      Target: {formatCurrency(goal.target_amount, preferences.currency)}
                    </span>
                    <span className="tabular-nums">
                      {completed
                        ? "Complete!"
                        : `${formatCurrency(remaining, preferences.currency)} left`}
                    </span>
                  </div>

                  {recentContribs.length > 0 ? (
                    <div className="space-y-1 rounded-xl bg-[var(--bg-secondary)]/70 p-2.5 text-[11px]">
                      <p className="font-medium text-[var(--text-secondary)]">
                        Recent contributions
                      </p>
                      {recentContribs.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between tabular-nums"
                        >
                          <span className="text-[var(--text-secondary)]">
                            {formatDisplayDate(c.contribution_date, preferences.date_format)}
                          </span>
                          <span className="font-medium text-[var(--status-success)]">
                            +{formatCurrency(c.amount, preferences.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-auto pt-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => setContribGoal(goal)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Contribution
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Goal Create / Edit Dialog */}
      <Dialog open={goalModalOpen} onOpenChange={setGoalModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingGoal ? "Edit Savings Goal" : "Create Savings Goal"}
            </DialogTitle>
            <DialogDescription>
              Define what you are saving for and your target amount.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={goalForm.handleSubmit(onSaveGoal)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="g-name">Goal Name</Label>
              <Input
                id="g-name"
                placeholder="e.g., Buy a Laptop"
                {...goalForm.register("name")}
              />
              {goalForm.formState.errors.name ? (
                <p className="text-xs text-[var(--status-danger)]">
                  {goalForm.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="g-target">Target Amount</Label>
                <Input
                  id="g-target"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="60000"
                  {...goalForm.register("target_amount", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="g-current">Current Saved</Label>
                <Input
                  id="g-current"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0"
                  {...goalForm.register("current_amount", { valueAsNumber: true })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="g-date">Target Date (optional)</Label>
                <Input id="g-date" type="date" {...goalForm.register("target_date")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="g-icon">Icon</Label>
                <SelectField id="g-icon" {...goalForm.register("icon")}>
                  {GOAL_ICONS.map((ic) => (
                    <option key={ic.value} value={ic.value}>
                      {ic.label}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="g-desc">Description (optional)</Label>
              <Textarea
                id="g-desc"
                rows={2}
                placeholder="Notes about this goal..."
                {...goalForm.register("description")}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setGoalModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={goalForm.formState.isSubmitting}>
                {goalForm.formState.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                {editingGoal ? "Save Changes" : "Create Goal"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Contribution Modal */}
      <Dialog open={Boolean(contribGoal)} onOpenChange={(o) => !o && setContribGoal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Contribution</DialogTitle>
            <DialogDescription>
              Contributing toward <strong>{contribGoal?.name}</strong>
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={contribForm.handleSubmit(onAddContribution)}
            className="space-y-4"
            noValidate
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="c-amt">Amount</Label>
                <Input
                  id="c-amt"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="2500"
                  {...contribForm.register("amount", { valueAsNumber: true })}
                />
                {contribForm.formState.errors.amount ? (
                  <p className="text-xs text-[var(--status-danger)]">
                    {contribForm.formState.errors.amount.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-date">Date</Label>
                <Input id="c-date" type="date" {...contribForm.register("contribution_date")} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-note">Note (optional)</Label>
              <Input
                id="c-note"
                placeholder="e.g., Monthly transfer"
                {...contribForm.register("note")}
              />
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 p-3 space-y-2">
              <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 accent-[var(--accent-primary)]"
                  {...contribForm.register("record_as_expense")}
                />
                <span>
                  <strong className="text-[var(--text-primary)]">
                    Also record as an expense transaction
                  </strong>
                  <br />
                  <span className="text-[var(--text-secondary)]">
                    Off by default to prevent double-counting savings transfers as spending.
                  </span>
                </span>
              </label>
              {contribForm.watch("record_as_expense") ? (
                <div className="pt-1">
                  <Label htmlFor="c-pm">Payment Method</Label>
                  <SelectField
                    id="c-pm"
                    className="mt-1 h-9 text-xs"
                    {...contribForm.register("payment_method")}
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </SelectField>
                </div>
              ) : null}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setContribGoal(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={contribForm.formState.isSubmitting}>
                {contribForm.formState.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Add Contribution
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deletingGoal)}
        onOpenChange={(o) => !o && setDeletingGoal(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete savings goal?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes <strong>{deletingGoal?.name}</strong> and its contribution
              history. Separate expense transactions are not affected.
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
