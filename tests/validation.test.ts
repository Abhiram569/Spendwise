import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  budgetSchema,
  goalContributionSchema,
  signupSchema,
  transactionSchema,
} from "@/lib/validation/schemas";

describe("Zod validation schemas", () => {
  it("rejects zero or negative transaction amounts", () => {
    expect(
      transactionSchema.safeParse({
        type: "expense",
        description: "Coffee",
        amount: 0,
        category: "Food",
        transaction_date: "2026-12-20",
        payment_method: "UPI",
      }).success,
    ).toBe(false);

    expect(
      transactionSchema.safeParse({
        type: "expense",
        description: "Coffee",
        amount: -150,
        category: "Food",
        transaction_date: "2026-12-20",
        payment_method: "UPI",
      }).success,
    ).toBe(false);
  });

  it("accepts a valid expense transaction", () => {
    const parsed = transactionSchema.safeParse({
      type: "expense",
      description: "Metro Pass",
      amount: 1200,
      category: "Transportation",
      transaction_date: "2026-12-20",
      payment_method: "UPI",
      notes: "Monthly pass",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.amount).toBe(1200);
    }
  });

  it("enforces password strength and matching confirmation on signup", () => {
    const weak = signupSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      password: "weak",
      confirmPassword: "weak",
    });
    expect(weak.success).toBe(false);

    const mismatch = signupSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      password: "Password123",
      confirmPassword: "Password124",
    });
    expect(mismatch.success).toBe(false);

    const valid = signupSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(valid.success).toBe(true);
  });

  it("rejects budget where end_date is before start_date or warning > critical", () => {
    const badDates = budgetSchema.safeParse({
      name: "Bad Dates",
      category: "Food",
      amount: 3000,
      start_date: "2026-12-20",
      end_date: "2026-12-01",
      alert_threshold: 80,
      warning_threshold: 70,
      critical_threshold: 90,
    });
    expect(badDates.success).toBe(false);

    const badThresholds = budgetSchema.safeParse({
      name: "Bad Thresholds",
      category: "Food",
      amount: 3000,
      start_date: "2026-12-01",
      end_date: "2026-12-31",
      alert_threshold: 80,
      warning_threshold: 95,
      critical_threshold: 80,
    });
    expect(badThresholds.success).toBe(false);
  });

  it("validates goal contribution with record_as_expense explicitly false", () => {
    const parsed = goalContributionSchema.safeParse({
      goal_id: "g-1",
      amount: 5000,
      contribution_date: "2026-12-20",
      record_as_expense: false,
      payment_method: "Bank Transfer",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.record_as_expense).toBe(false);
    }
  });
});

describe("Database RLS isolation policy coverage", () => {
  it("enables Row Level Security and auth.uid() policies on all 8 user-owned tables", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/0001_initial_schema.sql",
    );
    const sql = readFileSync(sqlPath, "utf8");

    const requiredTables = [
      "profiles",
      "user_preferences",
      "transactions",
      "budgets",
      "savings_goals",
      "goal_contributions",
      "recurring_payments",
      "notifications",
    ];

    for (const table of requiredTables) {
      expect(sql).toContain(`alter table public.${table} enable row level security;`);
    }
    expect(sql).toContain("auth.uid() = id");
    expect(sql).toContain("auth.uid() = user_id");
    expect(sql).toContain("idx_transactions_recurring_idempotent");
    expect(sql).toContain("confirm_recurring_payment");
  });
});
