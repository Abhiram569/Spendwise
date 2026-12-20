import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarDays,
  endOfDay,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
  subYears,
} from "date-fns";
import { CATEGORY_COLORS, RECURRING_FREQUENCIES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import type {
  AppNotification,
  Budget,
  CurrencyCode,
  RecurringFrequency,
  RecurringPayment,
  SavingsGoal,
  Transaction,
} from "@/types/domain";

export interface DateRange {
  start: Date;
  end: Date;
}

export interface PeriodSummary {
  totalBalance: number;
  income: number;
  expenses: number;
  netSavings: number;
  savingsRate: number;
  previousIncome: number;
  previousExpenses: number;
  previousNetSavings: number;
  incomeChangePct: number;
  expenseChangePct: number;
  savingsChangePct: number;
  balanceChangePct: number;
  transactionCount: number;
  averageDailyExpense: number;
}

export interface TrendPoint {
  label: string;
  key: string;
  income: number;
  expenses: number;
  savings: number;
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percentage: number;
  color: string;
  count: number;
}

export interface PaymentMethodBreakdownItem {
  method: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface BudgetUtilization {
  budget: Budget;
  spent: number;
  remaining: number;
  percentage: number;
  status: "healthy" | "warning" | "critical";
  overlappingBudgetIds: string[];
}

export interface FinancialInsight {
  id: string;
  title: string;
  description: string;
  tone: "positive" | "warning" | "danger" | "neutral";
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function percentageChange(current: number, previous: number): number {
  if (previous === 0) {
    if (current === 0) return 0;
    return current > 0 ? 100 : -100;
  }
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}

export function filterTransactionsByRange(
  transactions: Transaction[],
  range: DateRange,
): Transaction[] {
  const start = startOfDay(range.start);
  const end = endOfDay(range.end);
  return transactions.filter((tx) => {
    const dt = parseISO(tx.transaction_date);
    return isWithinInterval(dt, { start, end });
  });
}

export function calculateNetOfTransactions(transactions: Transaction[]): number {
  return roundCurrency(
    transactions.reduce((acc, tx) => {
      return tx.type === "income" ? acc + tx.amount : acc - tx.amount;
    }, 0),
  );
}

/**
 * Total Balance is strictly defined as openingBalance + net transactions
 * up through the reference end date (not just current-month income - expense).
 */
export function calculateBalanceAsOf(
  transactions: Transaction[],
  openingBalance: number,
  asOfDate: Date = new Date(),
): number {
  const cutoff = endOfDay(asOfDate);
  const eligible = transactions.filter((tx) => parseISO(tx.transaction_date) <= cutoff);
  return roundCurrency(openingBalance + calculateNetOfTransactions(eligible));
}

export function calculatePeriodSummary(
  transactions: Transaction[],
  openingBalance: number,
  currentRange: DateRange,
  previousRange: DateRange,
): PeriodSummary {
  const currentTxs = filterTransactionsByRange(transactions, currentRange);
  const previousTxs = filterTransactionsByRange(transactions, previousRange);

  const income = roundCurrency(
    currentTxs
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const expenses = roundCurrency(
    currentTxs
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const netSavings = roundCurrency(income - expenses);
  const savingsRate =
    income > 0 ? Math.round((netSavings / income) * 1000) / 10 : 0;

  const previousIncome = roundCurrency(
    previousTxs
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const previousExpenses = roundCurrency(
    previousTxs
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const previousNetSavings = roundCurrency(previousIncome - previousExpenses);

  const totalBalance = calculateBalanceAsOf(
    transactions,
    openingBalance,
    currentRange.end,
  );
  const previousBalance = calculateBalanceAsOf(
    transactions,
    openingBalance,
    previousRange.end,
  );

  const daysInRange = Math.max(
    1,
    differenceInCalendarDays(currentRange.end, currentRange.start) + 1,
  );

  return {
    totalBalance,
    income,
    expenses,
    netSavings,
    savingsRate,
    previousIncome,
    previousExpenses,
    previousNetSavings,
    incomeChangePct: percentageChange(income, previousIncome),
    expenseChangePct: percentageChange(expenses, previousExpenses),
    savingsChangePct: percentageChange(netSavings, previousNetSavings),
    balanceChangePct: percentageChange(totalBalance, previousBalance),
    transactionCount: currentTxs.length,
    averageDailyExpense: roundCurrency(expenses / daysInRange),
  };
}

export function getMonthRanges(referenceDate: Date = new Date()): {
  current: DateRange;
  previous: DateRange;
} {
  const prevMonth = subMonths(referenceDate, 1);
  return {
    current: {
      start: startOfMonth(referenceDate),
      end: endOfMonth(referenceDate),
    },
    previous: {
      start: startOfMonth(prevMonth),
      end: endOfMonth(prevMonth),
    },
  };
}

export function getTrendSeries(
  transactions: Transaction[],
  view: "weekly" | "monthly" | "yearly",
  referenceDate: Date = new Date(),
): TrendPoint[] {
  if (view === "weekly") {
    const start = subDays(startOfDay(referenceDate), 6);
    const points: TrendPoint[] = [];
    for (let i = 0; i < 7; i++) {
      const day = addDays(start, i);
      const key = format(day, "yyyy-MM-dd");
      const dayTxs = transactions.filter((t) => t.transaction_date === key);
      const income = roundCurrency(
        dayTxs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
      );
      const expenses = roundCurrency(
        dayTxs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
      );
      points.push({
        label: format(day, "EEE"),
        key,
        income,
        expenses,
        savings: roundCurrency(income - expenses),
      });
    }
    return points;
  }

  if (view === "monthly") {
    const points: TrendPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const monthDate = subMonths(referenceDate, i);
      const range = {
        start: startOfMonth(monthDate),
        end: endOfMonth(monthDate),
      };
      const monthTxs = filterTransactionsByRange(transactions, range);
      const income = roundCurrency(
        monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
      );
      const expenses = roundCurrency(
        monthTxs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
      );
      points.push({
        label: format(monthDate, "MMM yy"),
        key: format(monthDate, "yyyy-MM"),
        income,
        expenses,
        savings: roundCurrency(income - expenses),
      });
    }
    return points;
  }

  // yearly: last 12 months grouped into 12 monthly points (or quarters if multi-year)
  const years = new Set(
    transactions.map((t) => format(parseISO(t.transaction_date), "yyyy")),
  );
  if (years.size >= 2) {
    const sortedYears = Array.from(years).sort();
    return sortedYears.map((yr) => {
      const yTxs = transactions.filter((t) => t.transaction_date.startsWith(yr));
      const income = roundCurrency(
        yTxs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
      );
      const expenses = roundCurrency(
        yTxs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
      );
      return {
        label: yr,
        key: yr,
        income,
        expenses,
        savings: roundCurrency(income - expenses),
      };
    });
  }

  const yrStart = startOfYear(referenceDate);
  const points: TrendPoint[] = [];
  for (let i = 0; i < 12; i++) {
    const mDate = addMonths(yrStart, i);
    const range = { start: startOfMonth(mDate), end: endOfMonth(mDate) };
    const monthTxs = filterTransactionsByRange(transactions, range);
    const income = roundCurrency(
      monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
    );
    const expenses = roundCurrency(
      monthTxs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
    );
    points.push({
      label: format(mDate, "MMM"),
      key: format(mDate, "yyyy-MM"),
      income,
      expenses,
      savings: roundCurrency(income - expenses),
    });
  }
  return points;
}

export function getCategoryBreakdown(
  transactions: Transaction[],
  type: "expense" | "income" = "expense",
): CategoryBreakdownItem[] {
  const filtered = transactions.filter((t) => t.type === type);
  const total = filtered.reduce((s, t) => s + t.amount, 0);
  const grouped = new Map<string, { amount: number; count: number }>();

  for (const tx of filtered) {
    const prev = grouped.get(tx.category) ?? { amount: 0, count: 0 };
    grouped.set(tx.category, {
      amount: roundCurrency(prev.amount + tx.amount),
      count: prev.count + 1,
    });
  }

  return Array.from(grouped.entries())
    .map(([category, data]) => ({
      category,
      amount: data.amount,
      count: data.count,
      percentage: total > 0 ? Math.round((data.amount / total) * 1000) / 10 : 0,
      color: CATEGORY_COLORS[category] ?? "#9AA3B2",
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function getPaymentMethodBreakdown(
  transactions: Transaction[],
  type: "expense" | "income" = "expense",
): PaymentMethodBreakdownItem[] {
  const filtered = transactions.filter((t) => t.type === type);
  const total = filtered.reduce((s, t) => s + t.amount, 0);
  const grouped = new Map<string, { amount: number; count: number }>();

  for (const tx of filtered) {
    const prev = grouped.get(tx.payment_method) ?? { amount: 0, count: 0 };
    grouped.set(tx.payment_method, {
      amount: roundCurrency(prev.amount + tx.amount),
      count: prev.count + 1,
    });
  }

  return Array.from(grouped.entries())
    .map(([method, data]) => ({
      method,
      amount: data.amount,
      count: data.count,
      percentage: total > 0 ? Math.round((data.amount / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

/**
 * Computes utilization per budget AND identifies overlapping budgets in the same category.
 * Summary totals across budgets deduplicate matching transaction IDs so overlapping budgets
 * never double-count spending.
 */
export function calculateBudgetUtilizations(
  budgets: Budget[],
  transactions: Transaction[],
): BudgetUtilization[] {
  const expenses = transactions.filter((t) => t.type === "expense");

  return budgets.map((budget) => {
    const spent = roundCurrency(
      expenses
        .filter(
          (tx) =>
            tx.category === budget.category &&
            tx.transaction_date >= budget.start_date &&
            tx.transaction_date <= budget.end_date,
        )
        .reduce((sum, tx) => sum + tx.amount, 0),
    );

    const remaining = roundCurrency(budget.amount - spent);
    const percentage =
      budget.amount > 0 ? Math.round((spent / budget.amount) * 1000) / 10 : 0;

    let status: "healthy" | "warning" | "critical" = "healthy";
    if (percentage >= budget.critical_threshold) status = "critical";
    else if (percentage >= budget.warning_threshold) status = "warning";

    const overlappingBudgetIds = budgets
      .filter(
        (other) =>
          other.id !== budget.id &&
          other.category === budget.category &&
          rangesOverlap(
            budget.start_date,
            budget.end_date,
            other.start_date,
            other.end_date,
          ),
      )
      .map((other) => other.id);

    return {
      budget,
      spent,
      remaining,
      percentage,
      status,
      overlappingBudgetIds,
    };
  });
}

export function calculateDeduplicatedBudgetTotalSpent(
  budgets: Budget[],
  transactions: Transaction[],
): { totalBudgeted: number; totalSpent: number; remaining: number; percentage: number } {
  const totalBudgeted = roundCurrency(budgets.reduce((s, b) => s + b.amount, 0));
  const countedTxIds = new Set<string>();
  let totalSpent = 0;

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const matchesAnyBudget = budgets.some(
      (b) =>
        b.category === tx.category &&
        tx.transaction_date >= b.start_date &&
        tx.transaction_date <= b.end_date,
    );
    if (matchesAnyBudget && !countedTxIds.has(tx.id)) {
      countedTxIds.add(tx.id);
      totalSpent += tx.amount;
    }
  }

  totalSpent = roundCurrency(totalSpent);
  const remaining = roundCurrency(totalBudgeted - totalSpent);
  const percentage =
    totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 1000) / 10 : 0;

  return { totalBudgeted, totalSpent, remaining, percentage };
}

export function getNextRecurringDate(
  currentIsoDate: string,
  frequency: RecurringFrequency,
): string {
  const date = parseISO(currentIsoDate);
  let next: Date;
  switch (frequency) {
    case "daily":
      next = addDays(date, 1);
      break;
    case "weekly":
      next = addWeeks(date, 1);
      break;
    case "monthly":
      next = addMonths(date, 1);
      break;
    case "quarterly":
      next = addMonths(date, 3);
      break;
    case "yearly":
      next = addYears(date, 1);
      break;
  }
  return format(next, "yyyy-MM-dd");
}

export function calculateRecurringEstimates(payments: RecurringPayment[]): {
  monthlyEstimate: number;
  yearlyEstimate: number;
  activeCount: number;
} {
  const active = payments.filter((p) => p.is_active);
  let monthly = 0;
  let yearly = 0;

  for (const payment of active) {
    const meta = RECURRING_FREQUENCIES.find((f) => f.value === payment.frequency);
    if (!meta) continue;
    monthly += payment.amount * meta.monthlyMultiplier;
    yearly += payment.amount * meta.yearlyMultiplier;
  }

  return {
    monthlyEstimate: roundCurrency(monthly),
    yearlyEstimate: roundCurrency(yearly),
    activeCount: active.length,
  };
}

export function generateDeterministicInsights(
  transactions: Transaction[],
  budgets: Budget[],
  goals: SavingsGoal[],
  currency: CurrencyCode = "INR",
  referenceDate: Date = new Date(),
): FinancialInsight[] {
  const { current, previous } = getMonthRanges(referenceDate);
  const currentTxs = filterTransactionsByRange(transactions, current);
  const previousTxs = filterTransactionsByRange(transactions, previous);

  if (currentTxs.length === 0 && previousTxs.length === 0) {
    return [];
  }

  const insights: FinancialInsight[] = [];

  // 1. Category MoM spending changes
  const currentCats = getCategoryBreakdown(currentTxs, "expense");
  const prevCatsMap = new Map(
    getCategoryBreakdown(previousTxs, "expense").map((c) => [c.category, c.amount]),
  );

  for (const item of currentCats) {
    const prevAmount = prevCatsMap.get(item.category);
    if (prevAmount && prevAmount > 0) {
      const pct = percentageChange(item.amount, prevAmount);
      if (pct >= 10) {
        insights.push({
          id: `cat-up-${item.category}`,
          title: `${item.category} spending increased`,
          description: `Your ${item.category.toLowerCase()} spending is up ${pct}% (${formatCurrency(item.amount, currency)} vs ${formatCurrency(prevAmount, currency)}) compared to last month.`,
          tone: "warning",
        });
        break;
      } else if (pct <= -10) {
        insights.push({
          id: `cat-down-${item.category}`,
          title: `Lower ${item.category.toLowerCase()} expenses`,
          description: `You spent ${Math.abs(pct)}% less on ${item.category.toLowerCase()} this month compared to last month.`,
          tone: "positive",
        });
        break;
      }
    }
  }

  // 2. Budget threshold utilization
  const activeBudgets = budgets.filter((b) =>
    rangesOverlap(
      b.start_date,
      b.end_date,
      format(current.start, "yyyy-MM-dd"),
      format(current.end, "yyyy-MM-dd"),
    ),
  );
  const utilizations = calculateBudgetUtilizations(activeBudgets, transactions).sort(
    (a, b) => b.percentage - a.percentage,
  );
  const topBudget = utilizations[0];
  if (topBudget && topBudget.percentage >= topBudget.budget.warning_threshold) {
    insights.push({
      id: `budget-${topBudget.budget.id}`,
      title:
        topBudget.percentage >= 100
          ? `${topBudget.budget.name} exceeded`
          : `${topBudget.budget.name} nearing limit`,
      description: `You have used ${topBudget.percentage}% (${formatCurrency(topBudget.spent, currency)} of ${formatCurrency(topBudget.budget.amount, currency)}) of your ${topBudget.budget.category.toLowerCase()} budget.`,
      tone: topBudget.percentage >= topBudget.budget.critical_threshold ? "danger" : "warning",
    });
  }

  // 3. Savings comparison
  const currIncome = currentTxs
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const currExpense = currentTxs
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);
  const prevIncome = previousTxs
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const prevExpense = previousTxs
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);
  const currSavings = currIncome - currExpense;
  const prevSavings = prevIncome - prevExpense;
  const savingsDiff = roundCurrency(currSavings - prevSavings);

  if (previousTxs.length > 0 && Math.abs(savingsDiff) >= 100) {
    insights.push({
      id: "savings-diff",
      title: savingsDiff > 0 ? "Higher net savings" : "Savings dipped vs last month",
      description:
        savingsDiff > 0
          ? `You saved ${formatCurrency(savingsDiff, currency)} more this month than last month.`
          : `Your net savings are ${formatCurrency(Math.abs(savingsDiff), currency)} lower than last month.`,
      tone: savingsDiff > 0 ? "positive" : "warning",
    });
  } else if (currIncome > 0 && currSavings > 0) {
    const rate = Math.round((currSavings / currIncome) * 1000) / 10;
    insights.push({
      id: "savings-rate",
      title: `Savings rate: ${rate}%`,
      description: `Out of ${formatCurrency(currIncome, currency)} earned this month, you retained ${formatCurrency(currSavings, currency)}.`,
      tone: rate >= 20 ? "positive" : "neutral",
    });
  }

  // 4. Highest spending category
  if (currentCats[0] && insights.length < 4) {
    insights.push({
      id: "top-cat",
      title: `Top category: ${currentCats[0].category}`,
      description: `${currentCats[0].category} accounts for ${currentCats[0].percentage}% (${formatCurrency(currentCats[0].amount, currency)}) of your spending this month.`,
      tone: "neutral",
    });
  }

  // 5. Closest savings goal milestone
  const activeGoal = goals.find(
    (g) => g.current_amount > 0 && g.current_amount < g.target_amount,
  );
  if (activeGoal && insights.length < 5) {
    const pct = Math.round((activeGoal.current_amount / activeGoal.target_amount) * 100);
    const rem = roundCurrency(activeGoal.target_amount - activeGoal.current_amount);
    insights.push({
      id: `goal-${activeGoal.id}`,
      title: `${activeGoal.name}: ${pct}% reached`,
      description: `${formatCurrency(rem, currency)} remaining to reach your target of ${formatCurrency(activeGoal.target_amount, currency)}.`,
      tone: pct >= 75 ? "positive" : "neutral",
    });
  }

  return insights.slice(0, 4);
}

/**
 * Derive smart alert notifications deterministically from real budgets, goals, and recurring bills.
 * Uses dedupe_key so repeated recalculations never duplicate alerts.
 */
export function deriveSystemNotifications(
  userId: string,
  budgets: Budget[],
  transactions: Transaction[],
  goals: SavingsGoal[],
  recurringPayments: RecurringPayment[],
  currency: CurrencyCode = "INR",
  referenceDate: Date = new Date(),
): Omit<AppNotification, "id" | "is_read" | "created_at">[] {
  const results: Omit<AppNotification, "id" | "is_read" | "created_at">[] = [];
  const today = startOfDay(referenceDate);
  const todayIso = format(today, "yyyy-MM-dd");

  // Budget alerts
  for (const u of calculateBudgetUtilizations(budgets, transactions)) {
    if (u.percentage >= 100) {
      results.push({
        user_id: userId,
        title: `Budget exceeded: ${u.budget.name}`,
        message: `Spending reached ${formatCurrency(u.spent, currency)} (${u.percentage}% of ${formatCurrency(u.budget.amount, currency)}).`,
        kind: "danger",
        dedupe_key: `budget-exceeded-${u.budget.id}-${u.budget.start_date}`,
      });
    } else if (u.percentage >= u.budget.alert_threshold) {
      results.push({
        user_id: userId,
        title: `Budget alert: ${u.budget.name}`,
        message: `You have used ${u.percentage}% of your ${u.budget.category} budget (${formatCurrency(u.remaining, currency)} left).`,
        kind: "warning",
        dedupe_key: `budget-threshold-${u.budget.id}-${u.budget.start_date}`,
      });
    }
  }

  // Upcoming recurring payments
  for (const rec of recurringPayments) {
    if (!rec.is_active || !rec.reminder_enabled) continue;
    const due = parseISO(rec.next_payment_date);
    const daysLeft = differenceInCalendarDays(due, today);
    if (daysLeft >= 0 && daysLeft <= rec.reminder_days_before) {
      results.push({
        user_id: userId,
        title: `Upcoming payment: ${rec.name}`,
        message: `${formatCurrency(rec.amount, currency)} is due ${daysLeft === 0 ? "today" : `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`} (${rec.next_payment_date}).`,
        kind: daysLeft <= 1 ? "warning" : "info",
        dedupe_key: `recurring-${rec.id}-${rec.next_payment_date}`,
      });
    } else if (daysLeft < 0) {
      results.push({
        user_id: userId,
        title: `Overdue recurring payment: ${rec.name}`,
        message: `${formatCurrency(rec.amount, currency)} was scheduled for ${rec.next_payment_date}. Confirm payment once paid.`,
        kind: "danger",
        dedupe_key: `recurring-overdue-${rec.id}-${todayIso}`,
      });
    }
  }

  // Completed savings goals
  for (const goal of goals) {
    if (goal.current_amount >= goal.target_amount) {
      results.push({
        user_id: userId,
        title: `Goal achieved: ${goal.name}`,
        message: `Congratulations! You reached ${formatCurrency(goal.target_amount, currency)} for ${goal.name}.`,
        kind: "success",
        dedupe_key: `goal-complete-${goal.id}`,
      });
    }
  }

  return results;
}

export function resolveAnalyticsRange(
  preset:
    | "this_month"
    | "last_month"
    | "last_3_months"
    | "last_6_months"
    | "this_year"
    | "custom",
  customStart?: string,
  customEnd?: string,
  referenceDate: Date = new Date(),
): DateRange {
  switch (preset) {
    case "last_month": {
      const m = subMonths(referenceDate, 1);
      return { start: startOfMonth(m), end: endOfMonth(m) };
    }
    case "last_3_months":
      return {
        start: startOfMonth(subMonths(referenceDate, 2)),
        end: endOfMonth(referenceDate),
      };
    case "last_6_months":
      return {
        start: startOfMonth(subMonths(referenceDate, 5)),
        end: endOfMonth(referenceDate),
      };
    case "this_year":
      return {
        start: startOfYear(referenceDate),
        end: endOfYear(referenceDate),
      };
    case "custom": {
      const s = customStart ? parseISO(customStart) : startOfMonth(referenceDate);
      const e = customEnd ? parseISO(customEnd) : endOfMonth(referenceDate);
      return s <= e ? { start: s, end: e } : { start: e, end: s };
    }
    case "this_month":
    default:
      return {
        start: startOfMonth(referenceDate),
        end: endOfMonth(referenceDate),
      };
  }
}

export function getPreviousComparableRange(range: DateRange): DateRange {
  const days = Math.max(1, differenceInCalendarDays(range.end, range.start) + 1);
  return {
    start: subDays(range.start, days),
    end: subDays(range.start, 1),
  };
}

export function getWeekRange(referenceDate: Date = new Date()): DateRange {
  return {
    start: startOfWeek(referenceDate, { weekStartsOn: 1 }),
    end: endOfWeek(referenceDate, { weekStartsOn: 1 }),
  };
}

export function getPreviousYearRange(referenceDate: Date = new Date()): DateRange {
  const prev = subYears(referenceDate, 1);
  return {
    start: startOfYear(prev),
    end: endOfYear(prev),
  };
}
