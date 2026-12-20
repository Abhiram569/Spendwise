"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSpendWise } from "@/components/providers/spendwise-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from "@/lib/constants";
import { toISODate } from "@/lib/format";
import {
  transactionSchema,
  type TransactionInput,
} from "@/lib/validation/schemas";
import type { Transaction } from "@/types/domain";

interface TransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTransaction?: Transaction | null;
}

export function TransactionModal({
  open,
  onOpenChange,
  editingTransaction,
}: TransactionModalProps) {
  const { addTransaction, updateTransaction } = useSpendWise();
  const isEditing = Boolean(editingTransaction);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TransactionInput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: "expense",
      description: "",
      amount: undefined as unknown as number,
      category: "Food",
      transaction_date: toISODate(new Date()),
      payment_method: "UPI",
      notes: "",
    },
  });

  const selectedType = watch("type");
  const categories =
    selectedType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  React.useEffect(() => {
    if (!open) return;
    if (editingTransaction) {
      reset({
        type: editingTransaction.type,
        description: editingTransaction.description,
        amount: editingTransaction.amount,
        category: editingTransaction.category,
        transaction_date: editingTransaction.transaction_date,
        payment_method: editingTransaction.payment_method,
        notes: editingTransaction.notes ?? "",
      });
    } else {
      reset({
        type: "expense",
        description: "",
        amount: undefined as unknown as number,
        category: "Food",
        transaction_date: toISODate(new Date()),
        payment_method: "UPI",
        notes: "",
      });
    }
  }, [open, editingTransaction, reset]);

  const onTypeChange = (nextType: "income" | "expense") => {
    setValue("type", nextType, { shouldValidate: true });
    const list = nextType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setValue("category", list[0], { shouldValidate: true });
  };

  const onSubmit = async (values: TransactionInput) => {
    try {
      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, values);
        toast.success("Transaction updated successfully.");
      } else {
        await addTransaction(values);
        toast.success(
          `${values.type === "income" ? "Income" : "Expense"} recorded successfully.`,
        );
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save transaction.",
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Transaction" : "Add Transaction"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the transaction details below. Dashboard totals update immediately."
              : "Record an income or expense entry to keep your finances accurate."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {/* Type Switcher */}
          <div className="space-y-1.5">
            <Label>Transaction Type</Label>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-1">
              {(["expense", "income"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onTypeChange(t)}
                  className={`rounded-lg py-2 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    selectedType === t
                      ? t === "income"
                        ? "bg-[var(--status-success)]/20 text-[var(--status-success)]"
                        : "bg-[var(--status-danger)]/20 text-[var(--status-danger)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-description">Description</Label>
            <Input
              id="tx-description"
              placeholder={
                selectedType === "income"
                  ? "e.g., Monthly Salary, Freelance Invoice"
                  : "e.g., Groceries, Metro Pass, Broadband"
              }
              {...register("description")}
            />
            {errors.description ? (
              <p className="text-xs text-[var(--status-danger)]">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx-amount">Amount</Label>
              <Input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                {...register("amount", { valueAsNumber: true })}
              />
              {errors.amount ? (
                <p className="text-xs text-[var(--status-danger)]">
                  {errors.amount.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-date">Date</Label>
              <Input id="tx-date" type="date" {...register("transaction_date")} />
              {errors.transaction_date ? (
                <p className="text-xs text-[var(--status-danger)]">
                  {errors.transaction_date.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx-category">Category</Label>
              <SelectField id="tx-category" {...register("category")}>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </SelectField>
              {errors.category ? (
                <p className="text-xs text-[var(--status-danger)]">
                  {errors.category.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-method">Payment Method</Label>
              <SelectField id="tx-method" {...register("payment_method")}>
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </SelectField>
              {errors.payment_method ? (
                <p className="text-xs text-[var(--status-danger)]">
                  {errors.payment_method.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-notes">Notes (optional)</Label>
            <Textarea
              id="tx-notes"
              placeholder="Add any extra context, merchant, or receipt reference..."
              rows={2}
              {...register("notes")}
            />
            {errors.notes ? (
              <p className="text-xs text-[var(--status-danger)]">
                {errors.notes.message}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEditing ? (
                "Save Changes"
              ) : (
                "Add Transaction"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
