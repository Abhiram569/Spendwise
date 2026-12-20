"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { differenceInCalendarDays, parseISO, startOfDay } from "date-fns";
import { useForm } from "react-hook-form";
import {
  CheckCircle2,
  Loader2,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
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
import { SelectField } from "@/components/ui/select-field";
import { Skeleton } from "@/components/ui/skeleton";
import { calculateRecurringEstimates } from "@/lib/calculations/finance";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  RECURRING_FREQUENCIES,
} from "@/lib/constants";
import { formatCurrency, formatDisplayDate, toISODate } from "@/lib/format";
import {
  recurringPaymentSchema,
  type RecurringPaymentInput,
} from "@/lib/validation/schemas";
import type { RecurringPayment } from "@/types/domain";

export default function RecurringPage() {
  const {
    loading,
    preferences,
    recurringPayments,
    addRecurringPayment,
    updateRecurringPayment,
    deleteRecurringPayment,
    confirmRecurringPayment,
  } = useSpendWise();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<RecurringPayment | null>(null);
  const [deleting, setDeleting] = React.useState<RecurringPayment | null>(null);
  const [confirming, setConfirming] = React.useState<RecurringPayment | null>(null);
  const [paidDate, setPaidDate] = React.useState(toISODate(new Date()));

  const estimates = React.useMemo(
    () => calculateRecurringEstimates(recurringPayments),
    [recurringPayments],
  );

  const form = useForm<RecurringPaymentInput>({
    resolver: zodResolver(recurringPaymentSchema),
    defaultValues: {
      name: "",
      amount: undefined as unknown as number,
      frequency: "monthly",
      category: "Bills",
      next_payment_date: toISODate(new Date()),
      payment_method: "UPI",
      reminder_enabled: true,
      reminder_days_before: 3,
      is_active: true,
    },
  });

  React.useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      form.reset({
        name: editing.name,
        amount: editing.amount,
        frequency: editing.frequency,
        category: editing.category,
        next_payment_date: editing.next_payment_date,
        payment_method: editing.payment_method,
        reminder_enabled: editing.reminder_enabled,
        reminder_days_before: editing.reminder_days_before,
        is_active: editing.is_active,
      });
    } else {
      form.reset({
        name: "",
        amount: undefined as unknown as number,
        frequency: "monthly",
        category: "Bills",
        next_payment_date: toISODate(new Date()),
        payment_method: "UPI",
        reminder_enabled: true,
        reminder_days_before: 3,
        is_active: true,
      });
    }
  }, [modalOpen, editing, form]);

  const onSubmit = async (values: RecurringPaymentInput) => {
    try {
      if (editing) {
        await updateRecurringPayment(editing.id, values);
        toast.success("Recurring payment updated.");
      } else {
        await addRecurringPayment(values);
        toast.success("Recurring payment added.");
      }
      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save payment.");
    }
  };

  const handleToggleActive = async (rec: RecurringPayment) => {
    try {
      await updateRecurringPayment(rec.id, {
        name: rec.name,
        amount: rec.amount,
        frequency: rec.frequency,
        category: rec.category,
        next_payment_date: rec.next_payment_date,
        payment_method: rec.payment_method,
        reminder_enabled: rec.reminder_enabled,
        reminder_days_before: rec.reminder_days_before,
        is_active: !rec.is_active,
      });
      toast.success(rec.is_active ? "Subscription paused." : "Subscription resumed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handleConfirmPaid = async () => {
    if (!confirming) return;
    try {
      await confirmRecurringPayment(confirming.id, paidDate);
      toast.success(
        `${confirming.name} recorded as paid and next due date advanced.`,
      );
      setConfirming(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to confirm payment.",
      );
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteRecurringPayment(deleting.id);
      toast.success("Recurring payment removed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete.");
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  const today = startOfDay(new Date());

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Recurring Payments &amp; Subscriptions
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Expenses are only logged upon explicit confirmation — never silently duplicated.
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
          Add Recurring Payment
        </Button>
      </div>

      {/* Estimates */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-[var(--text-secondary)]">Active Subscriptions</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">
            {estimates.activeCount}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[var(--text-secondary)]">
            Estimated Monthly Cost
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[var(--accent-primary)]">
            {formatCurrency(estimates.monthlyEstimate, preferences.currency)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[var(--text-secondary)]">
            Estimated Yearly Cost
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">
            {formatCurrency(estimates.yearlyEstimate, preferences.currency)}
          </p>
        </Card>
      </div>

      {recurringPayments.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No recurring payments tracked"
          description="Add rent, broadband, mobile recharge, Netflix, Spotify, or software tools."
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Recurring Payment
            </Button>
          }
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Scheduled Payments</CardTitle>
            <CardDescription>
              Use &ldquo;Mark Paid&rdquo; to idempotently create an expense and advance the next due date.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 text-[var(--text-secondary)]">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Frequency</th>
                    <th className="px-4 py-3 font-medium">Next Due</th>
                    <th className="px-4 py-3 font-medium">Method</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Amount</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]/60">
                  {recurringPayments.map((rec) => {
                    const daysLeft = differenceInCalendarDays(
                      parseISO(rec.next_payment_date),
                      today,
                    );
                    const dueLabel =
                      daysLeft < 0
                        ? `${Math.abs(daysLeft)}d overdue`
                        : daysLeft === 0
                          ? "Due today"
                          : `In ${daysLeft}d`;

                    return (
                      <tr
                        key={rec.id}
                        className="transition-colors hover:bg-[var(--bg-elevated)]/40"
                      >
                        <td className="px-4 py-3">
                          <p className="font-medium text-[var(--text-primary)]">
                            {rec.name}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {rec.category}
                          </p>
                        </td>
                        <td className="px-4 py-3 capitalize text-[var(--text-secondary)]">
                          {rec.frequency}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-[var(--text-primary)]">
                            {formatDisplayDate(rec.next_payment_date, preferences.date_format)}
                          </p>
                          {rec.is_active ? (
                            <p
                              className={`text-[11px] ${
                                daysLeft < 0
                                  ? "text-[var(--status-danger)]"
                                  : daysLeft <= rec.reminder_days_before
                                    ? "text-[var(--status-warning)]"
                                    : "text-[var(--text-secondary)]"
                              }`}
                            >
                              {dueLabel}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          {rec.payment_method}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={rec.is_active ? "success" : "secondary"}>
                            {rec.is_active ? "Active" : "Paused"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatCurrency(rec.amount, preferences.currency)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {rec.is_active ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-7 px-2.5 text-[11px]"
                                onClick={() => {
                                  setPaidDate(toISODate(new Date()));
                                  setConfirming(rec);
                                }}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-success)]" />
                                Mark Paid
                              </Button>
                            ) : null}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={rec.is_active ? `Pause ${rec.name}` : `Resume ${rec.name}`}
                              onClick={() => void handleToggleActive(rec)}
                            >
                              {rec.is_active ? (
                                <Pause className="h-3.5 w-3.5" />
                              ) : (
                                <Play className="h-3.5 w-3.5" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={`Edit ${rec.name}`}
                              onClick={() => {
                                setEditing(rec);
                                setModalOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-[var(--status-danger)]"
                              aria-label={`Delete ${rec.name}`}
                              onClick={() => setDeleting(rec)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Recurring Payment" : "Add Recurring Payment"}
            </DialogTitle>
            <DialogDescription>
              Schedule a subscription or bill with optional upcoming reminders.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="r-name">Payment Name</Label>
              <Input
                id="r-name"
                placeholder="e.g., Netflix, Broadband, Rent"
                {...form.register("name")}
              />
              {form.formState.errors.name ? (
                <p className="text-xs text-[var(--status-danger)]">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="r-amt">Amount</Label>
                <Input
                  id="r-amt"
                  type="number"
                  step="0.01"
                  min="0.01"
                  {...form.register("amount", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-freq">Frequency</Label>
                <SelectField id="r-freq" {...form.register("frequency")}>
                  {RECURRING_FREQUENCIES.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="r-cat">Category</Label>
                <SelectField id="r-cat" {...form.register("category")}>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-pm">Payment Method</Label>
                <SelectField id="r-pm" {...form.register("payment_method")}>
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="r-date">Next Payment Date</Label>
                <Input id="r-date" type="date" {...form.register("next_payment_date")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-rem">Remind Days Before</Label>
                <Input
                  id="r-rem"
                  type="number"
                  min="0"
                  max="30"
                  {...form.register("reminder_days_before", { valueAsNumber: true })}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-[var(--accent-primary)]"
                  {...form.register("reminder_enabled")}
                />
                Enable reminders
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-[var(--accent-primary)]"
                  {...form.register("is_active")}
                />
                Active schedule
              </label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                {editing ? "Save Changes" : "Add Payment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Paid Modal */}
      <Dialog open={Boolean(confirming)} onOpenChange={(o) => !o && setConfirming(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm recurring payment</DialogTitle>
            <DialogDescription>
              Log <strong>{confirming?.name}</strong> (
              {confirming ? formatCurrency(confirming.amount, preferences.currency) : ""}) as
              an expense and advance its schedule safely.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="paid-date">Payment Date</Label>
            <Input
              id="paid-date"
              type="date"
              value={paidDate}
              onChange={(e) => setPaidDate(e.target.value)}
            />
            <p className="text-[11px] text-[var(--text-secondary)]">
              Protected by an idempotency key on the scheduled occurrence date (
              {confirming?.next_payment_date}) to prevent duplicate charges.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(null)}>
              Cancel
            </Button>
            <Button variant="success" onClick={() => void handleConfirmPaid()}>
              Confirm &amp; Record Expense
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete recurring payment?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes <strong>{deleting?.name}</strong> from your schedule. Past
              confirmed transactions remain intact.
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
