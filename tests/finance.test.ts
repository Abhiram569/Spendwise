import { describe, expect, it } from "vitest";
import {
  calculateBalanceAsOf,
  calculateBudgetUtilizations,
  calculateDeduplicatedBudgetTotalSpent,
  calculatePeriodSummary,
  calculateRecurringEstimates,
  deriveSystemNotifications,
  filterTransactionsByRange,
  generateDeterministicInsights,
  getCategoryBreakdown,
  getNextRecurringDate,
  percentageChange,
} from "@/lib/calculations/finance";
import { buildDemoDataset } from "@/lib/demo-data";
import { buildTransactionsCsv } from "@/lib/reports";
import type { Budget, RecurringPayment, Transaction } from "@/types/domain";

const sampleTxs: Transaction[] = [
  {
    id: "t1",
    user_id: "u1",
    description: "Salary",
    amount: 25000,
    type: "income",
    category: "Salary",
    transaction_date: "2026-12-01",
    payment_method: "Bank Transfer",
    notes: null,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "t2",
    user_id: "u1",
    description: "Groceries",
    amount: 4000,
    type: "expense",
    category: "Food",
    transaction_date: "2026-12-05",
    payment_method: "UPI",
    notes: null,
    created_at: "2026-12-05T00:00:00Z",
    updated_at: "2026-12-05T00:00:00Z",
  },
  {
    id: "t3",
    user_id: "u1",
    description: "Transport",
    amount: 2000,
    type: "expense",
    category: "Transportation",
    transaction_date: "2026-12-07",
    payment_method: "UPI",
    notes: null,
    created_at: "2026-12-07T00:00:00Z",
    updated_at: "2026-12-07T00:00:00Z",
  },
  {
    id: "t-prev-1",
    user_id: "u1",
    description: "Nov Salary",
    amount: 20000,
    type: "income",
    category: "Salary",
    transaction_date: "2026-11-01",
    payment_method: "Bank Transfer",
    notes: null,
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-01T00:00:00Z",
  },
  {
    id: "t-prev-2",
    user_id: "u1",
    description: "Nov Food",
    amount: 3000,
    type: "expense",
    category: "Food",
    transaction_date: "2026-11-10",
    payment_method: "UPI",
    notes: null,
    created_at: "2026-11-10T00:00:00Z",
    updated_at: "2026-11-10T00:00:00Z",
  },
];

describe("Financial calculations", () => {
  it("calculates Total Balance as opening balance + net transactions", () => {
    const balance = calculateBalanceAsOf(
      sampleTxs,
      10000,
      new Date("2026-12-31"),
    );
    // 10000 + (25000 + 20000) - (4000 + 2000 + 3000) = 46000
    expect(balance).toBe(46000);
  });

  it("computes period summary, savings rate, and MoM deltas accurately", () => {
    const summary = calculatePeriodSummary(
      sampleTxs,
      10000,
      { start: new Date("2026-12-01"), end: new Date("2026-12-31") },
      { start: new Date("2026-11-01"), end: new Date("2026-11-30") },
    );
    expect(summary.income).toBe(25000);
    expect(summary.expenses).toBe(6000);
    expect(summary.netSavings).toBe(19000);
    expect(summary.savingsRate).toBe(76);
    expect(summary.incomeChangePct).toBe(25);
    expect(summary.expenseChangePct).toBe(100);
    expect(summary.totalBalance).toBe(46000);
  });

  it("handles zero previous denominator gracefully in percentageChange", () => {
    expect(percentageChange(0, 0)).toBe(0);
    expect(percentageChange(500, 0)).toBe(100);
    expect(percentageChange(-500, 0)).toBe(-100);
  });

  it("computes demo dataset current month totals matching specification", () => {
    const ref = new Date("2026-12-20");
    const demo = buildDemoDataset(ref);
    const decTxs = filterTransactionsByRange(demo.transactions, {
      start: new Date("2026-12-01"),
      end: new Date("2026-12-31"),
    });
    const income = decTxs
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + t.amount, 0);
    const expense = decTxs
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + t.amount, 0);
    expect(income).toBe(25000);
    expect(expense).toBe(17500);
    expect(income - expense).toBe(7500);

    const breakdown = getCategoryBreakdown(decTxs, "expense");
    const map = new Map(breakdown.map((b) => [b.category, b.amount]));
    expect(map.get("Food")).toBe(4000);
    expect(map.get("Transportation")).toBe(2000);
    expect(map.get("Shopping")).toBe(3000);
    expect(map.get("Education")).toBe(2500);
    expect(map.get("Bills")).toBe(2000);
    expect(map.get("Entertainment")).toBe(1000);
    expect(map.get("Other")).toBe(3000);
  });
});

describe("Budget calculations & overlap protection", () => {
  const overlappingBudgets: Budget[] = [
    {
      id: "b1",
      user_id: "u1",
      name: "Food Full Month",
      category: "Food",
      amount: 5000,
      start_date: "2026-12-01",
      end_date: "2026-12-31",
      alert_threshold: 80,
      warning_threshold: 70,
      critical_threshold: 90,
      created_at: "2026-12-01T00:00:00Z",
    },
    {
      id: "b2",
      user_id: "u1",
      name: "Food First Half",
      category: "Food",
      amount: 2500,
      start_date: "2026-12-01",
      end_date: "2026-12-15",
      alert_threshold: 80,
      warning_threshold: 70,
      critical_threshold: 90,
      created_at: "2026-12-01T00:00:00Z",
    },
  ];

  it("detects overlapping budgets and assigns threshold statuses", () => {
    const utils = calculateBudgetUtilizations(overlappingBudgets, sampleTxs);
    expect(utils[0]!.spent).toBe(4000);
    expect(utils[0]!.percentage).toBe(80);
    expect(utils[0]!.status).toBe("warning");
    expect(utils[0]!.overlappingBudgetIds).toEqual(["b2"]);
    expect(utils[1]!.status).toBe("critical");
  });

  it("deduplicates total spent across overlapping budgets", () => {
    const summary = calculateDeduplicatedBudgetTotalSpent(
      overlappingBudgets,
      sampleTxs,
    );
    expect(summary.totalBudgeted).toBe(7500);
    // t2 (4000) matches both budgets, must only be counted once!
    expect(summary.totalSpent).toBe(4000);
  });
});

describe("Recurring payment schedule & estimates", () => {
  it("advances dates accurately for all supported frequencies", () => {
    expect(getNextRecurringDate("2026-12-01", "daily")).toBe("2026-12-02");
    expect(getNextRecurringDate("2026-12-01", "weekly")).toBe("2026-12-08");
    expect(getNextRecurringDate("2026-12-01", "monthly")).toBe("2027-01-01");
    expect(getNextRecurringDate("2026-12-01", "quarterly")).toBe("2027-03-01");
    expect(getNextRecurringDate("2026-12-01", "yearly")).toBe("2027-12-01");
  });

  it("excludes paused subscriptions from monthly/yearly estimates", () => {
    const recs: RecurringPayment[] = [
      {
        id: "r1",
        user_id: "u1",
        name: "Internet",
        amount: 1000,
        frequency: "monthly",
        category: "Bills",
        next_payment_date: "2026-12-25",
        payment_method: "UPI",
        reminder_enabled: true,
        reminder_days_before: 3,
        is_active: true,
        last_paid_date: null,
        created_at: "2026-12-01T00:00:00Z",
      },
      {
        id: "r2",
        user_id: "u1",
        name: "Domain",
        amount: 1200,
        frequency: "yearly",
        category: "Education",
        next_payment_date: "2027-06-01",
        payment_method: "Credit Card",
        reminder_enabled: true,
        reminder_days_before: 7,
        is_active: true,
        last_paid_date: null,
        created_at: "2026-12-01T00:00:00Z",
      },
      {
        id: "r3",
        user_id: "u1",
        name: "Cancelled App",
        amount: 500,
        frequency: "monthly",
        category: "Entertainment",
        next_payment_date: "2026-12-29",
        payment_method: "Credit Card",
        reminder_enabled: false,
        reminder_days_before: 3,
        is_active: false,
        last_paid_date: null,
        created_at: "2026-12-01T00:00:00Z",
      },
    ];
    const est = calculateRecurringEstimates(recs);
    expect(est.activeCount).toBe(2);
    expect(est.monthlyEstimate).toBe(1100);
    expect(est.yearlyEstimate).toBe(13200);
  });
});

describe("Insights, notifications, and CSV escaping", () => {
  it("returns empty insights when there is no transaction data", () => {
    const insights = generateDeterministicInsights([], [], [], "INR", new Date("2026-12-20"));
    expect(insights).toEqual([]);
  });

  it("derives deduplicated notifications for completed goals and upcoming bills", () => {
    const alerts = deriveSystemNotifications(
      "u1",
      [],
      [],
      [
        {
          id: "g1",
          user_id: "u1",
          name: "Emergency Fund",
          target_amount: 10000,
          current_amount: 10000,
          target_date: null,
          description: null,
          icon: "shield",
          created_at: "2026-12-01T00:00:00Z",
        },
      ],
      [
        {
          id: "r1",
          user_id: "u1",
          name: "Netflix",
          amount: 499,
          frequency: "monthly",
          category: "Entertainment",
          next_payment_date: "2026-12-22",
          payment_method: "Credit Card",
          reminder_enabled: true,
          reminder_days_before: 5,
          is_active: true,
          last_paid_date: null,
          created_at: "2026-12-01T00:00:00Z",
        },
      ],
      "INR",
      new Date("2026-12-20"),
    );
    expect(alerts.some((a) => a.dedupe_key === "goal-complete-g1")).toBe(true);
    expect(alerts.some((a) => a.dedupe_key === "recurring-r1-2026-12-22")).toBe(true);
  });

  it("protects CSV export cells against formula injection", () => {
    const maliciousTx: Transaction = {
      ...sampleTxs[0]!,
      description: "=CMD|' /C calc'!A0",
    };
    const csv = buildTransactionsCsv([maliciousTx], "DD MMM YYYY");
    expect(csv).toContain("'=CMD|' /C calc'!A0");
  });
});
