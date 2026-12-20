import { addDays, endOfMonth, format, startOfMonth, subMonths } from "date-fns";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  DEMO_USER_ID,
} from "@/lib/constants";
import type { SpendWiseDataset, Transaction } from "@/types/domain";

function dayInMonth(base: Date, day: number): string {
  const start = startOfMonth(base);
  const end = endOfMonth(base);
  const clampedDay = Math.min(Math.max(day, 1), end.getDate());
  return format(new Date(start.getFullYear(), start.getMonth(), clampedDay), "yyyy-MM-dd");
}

function makeTx(
  id: string,
  description: string,
  amount: number,
  type: "income" | "expense",
  category: string,
  date: string,
  payment_method: Transaction["payment_method"],
  notes: string | null = null,
): Transaction {
  return {
    id,
    user_id: DEMO_USER_ID,
    description,
    amount,
    type,
    category,
    transaction_date: date,
    payment_method,
    notes,
    created_at: `${date}T09:00:00.000Z`,
    updated_at: `${date}T09:00:00.000Z`,
  };
}

/**
 * Generates realistic multi-month sample data for Development / Demo Mode.
 * Current month totals match the product specification:
 *   Income: ₹25,000 | Expenses: ₹17,500 | Savings: ₹7,500
 *   Food: ₹4,000 | Transportation: ₹2,000 | Shopping: ₹3,000
 *   Education: ₹2,500 | Bills: ₹2,000 | Entertainment: ₹1,000 | Other: ₹3,000
 */
export function buildDemoDataset(referenceDate: Date = new Date()): SpendWiseDataset {
  const m0 = referenceDate;
  const m1 = subMonths(referenceDate, 1);
  const m2 = subMonths(referenceDate, 2);
  const m3 = subMonths(referenceDate, 3);
  const m4 = subMonths(referenceDate, 4);
  const m5 = subMonths(referenceDate, 5);

  const monthStart = format(startOfMonth(m0), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(m0), "yyyy-MM-dd");
  const prevStart = format(startOfMonth(m1), "yyyy-MM-dd");
  const prevEnd = format(endOfMonth(m1), "yyyy-MM-dd");

  const transactions: Transaction[] = [
    // --- Current Month (m0): Income ₹25,000 | Expenses ₹17,500 | Savings ₹7,500 ---
    makeTx("tx-m0-inc-1", "Monthly Stipend & Internship Salary", 20000, "income", "Salary", dayInMonth(m0, 1), "Bank Transfer", "Primary monthly income"),
    makeTx("tx-m0-inc-2", "Freelance UI Audit Project", 5000, "income", "Freelance", dayInMonth(m0, 11), "UPI", "Landing page design review"),

    // Food = ₹4,000
    makeTx("tx-m0-exp-1", "Monthly Groceries - DMart", 2400, "expense", "Food", dayInMonth(m0, 3), "UPI", "Rice, vegetables, pantry items"),
    makeTx("tx-m0-exp-2", "College Cafeteria & Lunch", 950, "expense", "Food", dayInMonth(m0, 9), "UPI"),
    makeTx("tx-m0-exp-3", "Weekend Dinner with Friends", 650, "expense", "Food", dayInMonth(m0, 14), "Debit Card"),

    // Transportation = ₹2,000
    makeTx("tx-m0-exp-4", "Metro Card Monthly Pass", 1200, "expense", "Transportation", dayInMonth(m0, 2), "UPI"),
    makeTx("tx-m0-exp-5", "Fuel & Local Commute", 800, "expense", "Transportation", dayInMonth(m0, 12), "Cash"),

    // Shopping = ₹3,000
    makeTx("tx-m0-exp-6", "Desk Lamp & Ergonomic Stand", 1850, "expense", "Shopping", dayInMonth(m0, 6), "Credit Card"),
    makeTx("tx-m0-exp-7", "Essential Clothing", 1150, "expense", "Shopping", dayInMonth(m0, 15), "Debit Card"),

    // Education = ₹2,500
    makeTx("tx-m0-exp-8", "Online Full-Stack Course", 1800, "expense", "Education", dayInMonth(m0, 4), "Credit Card"),
    makeTx("tx-m0-exp-9", "Technical Books & Stationery", 700, "expense", "Education", dayInMonth(m0, 13), "UPI"),

    // Bills = ₹2,000
    makeTx("tx-m0-exp-10", "Broadband Internet Bill", 999, "expense", "Bills", dayInMonth(m0, 5), "UPI"),
    makeTx("tx-m0-exp-11", "Mobile Recharge (Quarterly Avg)", 401, "expense", "Bills", dayInMonth(m0, 7), "UPI"),
    makeTx("tx-m0-exp-12", "Electricity Share", 600, "expense", "Bills", dayInMonth(m0, 10), "Bank Transfer"),

    // Entertainment = ₹1,000
    makeTx("tx-m0-exp-13", "Netflix & Spotify Subscriptions", 618, "expense", "Entertainment", dayInMonth(m0, 8), "Credit Card"),
    makeTx("tx-m0-exp-14", "Movie Ticket & Snacks", 382, "expense", "Entertainment", dayInMonth(m0, 16), "UPI"),

    // Other = ₹3,000
    makeTx("tx-m0-exp-15", "Shared PG Maintenance", 2100, "expense", "Other", dayInMonth(m0, 2), "Bank Transfer"),
    makeTx("tx-m0-exp-16", "Gym & Miscellaneous", 900, "expense", "Other", dayInMonth(m0, 17), "Cash"),

    // --- Month -1 (m1): Income ₹23,500 | Expenses ₹18,100 ---
    makeTx("tx-m1-inc-1", "Monthly Stipend & Salary", 20000, "income", "Salary", dayInMonth(m1, 1), "Bank Transfer"),
    makeTx("tx-m1-inc-2", "Weekend Tutoring", 3500, "income", "Freelance", dayInMonth(m1, 14), "UPI"),
    makeTx("tx-m1-exp-1", "Groceries & Meal Prep", 2600, "expense", "Food", dayInMonth(m1, 4), "UPI"),
    makeTx("tx-m1-exp-2", "Dining Out & Coffee", 1050, "expense", "Food", dayInMonth(m1, 18), "Debit Card"),
    makeTx("tx-m1-exp-3", "Metro Pass & Auto", 1850, "expense", "Transportation", dayInMonth(m1, 3), "UPI"),
    makeTx("tx-m1-exp-4", "Running Shoes", 3400, "expense", "Shopping", dayInMonth(m1, 12), "Credit Card"),
    makeTx("tx-m1-exp-5", "Certification Exam Fee", 2200, "expense", "Education", dayInMonth(m1, 9), "Debit Card"),
    makeTx("tx-m1-exp-6", "Internet & Utilities", 2100, "expense", "Bills", dayInMonth(m1, 5), "UPI"),
    makeTx("tx-m1-exp-7", "Streaming & Events", 1300, "expense", "Entertainment", dayInMonth(m1, 20), "Credit Card"),
    makeTx("tx-m1-exp-8", "Pharmacy & Checkup", 900, "expense", "Healthcare", dayInMonth(m1, 22), "Cash"),
    makeTx("tx-m1-exp-9", "PG Maintenance & Misc", 2700, "expense", "Other", dayInMonth(m1, 2), "Bank Transfer"),

    // --- Month -2 (m2): Income ₹24,000 | Expenses ₹16,400 ---
    makeTx("tx-m2-inc-1", "Monthly Stipend & Salary", 20000, "income", "Salary", dayInMonth(m2, 1), "Bank Transfer"),
    makeTx("tx-m2-inc-2", "Freelance Bug Fix", 4000, "income", "Freelance", dayInMonth(m2, 15), "Bank Transfer"),
    makeTx("tx-m2-exp-1", "Groceries & Restaurants", 3800, "expense", "Food", dayInMonth(m2, 6), "UPI"),
    makeTx("tx-m2-exp-2", "Commute & Fuel", 1900, "expense", "Transportation", dayInMonth(m2, 4), "UPI"),
    makeTx("tx-m2-exp-3", "Backpack & Accessories", 2400, "expense", "Shopping", dayInMonth(m2, 16), "Credit Card"),
    makeTx("tx-m2-exp-4", "Books & Cloud Lab Credits", 2100, "expense", "Education", dayInMonth(m2, 11), "Debit Card"),
    makeTx("tx-m2-exp-5", "Utilities & Mobile", 1950, "expense", "Bills", dayInMonth(m2, 5), "UPI"),
    makeTx("tx-m2-exp-6", "Subscriptions & Movies", 1150, "expense", "Entertainment", dayInMonth(m2, 19), "Credit Card"),
    makeTx("tx-m2-exp-7", "Housing Share & Misc", 3100, "expense", "Other", dayInMonth(m2, 2), "Bank Transfer"),

    // --- Month -3 (m3): Income ₹22,000 | Expenses ₹15,800 ---
    makeTx("tx-m3-inc-1", "Monthly Stipend & Salary", 19000, "income", "Salary", dayInMonth(m3, 1), "Bank Transfer"),
    makeTx("tx-m3-inc-2", "Merit Scholarship", 3000, "income", "Scholarship", dayInMonth(m3, 10), "Bank Transfer"),
    makeTx("tx-m3-exp-1", "Groceries & Dining", 3600, "expense", "Food", dayInMonth(m3, 5), "UPI"),
    makeTx("tx-m3-exp-2", "Local Transport", 1700, "expense", "Transportation", dayInMonth(m3, 3), "Cash"),
    makeTx("tx-m3-exp-3", "Apparel & Essentials", 2600, "expense", "Shopping", dayInMonth(m3, 13), "Debit Card"),
    makeTx("tx-m3-exp-4", "Semester Study Material", 2800, "expense", "Education", dayInMonth(m3, 8), "UPI"),
    makeTx("tx-m3-exp-5", "Broadband & Electricity", 1900, "expense", "Bills", dayInMonth(m3, 6), "UPI"),
    makeTx("tx-m3-exp-6", "Weekend Outing", 900, "expense", "Entertainment", dayInMonth(m3, 21), "UPI"),
    makeTx("tx-m3-exp-7", "Misc Expenses", 2300, "expense", "Other", dayInMonth(m3, 19), "Cash"),

    // --- Month -4 (m4): Income ₹21,500 | Expenses ₹14,900 ---
    makeTx("tx-m4-inc-1", "Monthly Stipend", 19000, "income", "Salary", dayInMonth(m4, 1), "Bank Transfer"),
    makeTx("tx-m4-inc-2", "Dividend Payout", 2500, "income", "Investments", dayInMonth(m4, 17), "Bank Transfer"),
    makeTx("tx-m4-exp-1", "Food & Groceries", 3400, "expense", "Food", dayInMonth(m4, 7), "UPI"),
    makeTx("tx-m4-exp-2", "Train & Metro", 2100, "expense", "Travel", dayInMonth(m4, 11), "Debit Card"),
    makeTx("tx-m4-exp-3", "Headphones", 2200, "expense", "Shopping", dayInMonth(m4, 15), "Credit Card"),
    makeTx("tx-m4-exp-4", "Workshop Registration", 1600, "expense", "Education", dayInMonth(m4, 9), "UPI"),
    makeTx("tx-m4-exp-5", "Internet & Phone", 1850, "expense", "Bills", dayInMonth(m4, 4), "UPI"),
    makeTx("tx-m4-exp-6", "Streaming", 950, "expense", "Entertainment", dayInMonth(m4, 12), "Credit Card"),
    makeTx("tx-m4-exp-7", "Maintenance & Misc", 2800, "expense", "Other", dayInMonth(m4, 2), "Bank Transfer"),

    // --- Month -5 (m5): Income ₹20,000 | Expenses ₹14,200 ---
    makeTx("tx-m5-inc-1", "Monthly Stipend", 18000, "income", "Salary", dayInMonth(m5, 1), "Bank Transfer"),
    makeTx("tx-m5-inc-2", "Cashback & Refunds", 2000, "income", "Refund", dayInMonth(m5, 14), "UPI"),
    makeTx("tx-m5-exp-1", "Groceries & Canteen", 3500, "expense", "Food", dayInMonth(m5, 6), "UPI"),
    makeTx("tx-m5-exp-2", "Transport Pass", 1600, "expense", "Transportation", dayInMonth(m5, 3), "Cash"),
    makeTx("tx-m5-exp-3", "Workwear & Shoes", 2500, "expense", "Shopping", dayInMonth(m5, 18), "Debit Card"),
    makeTx("tx-m5-exp-4", "Course Subscription", 1500, "expense", "Education", dayInMonth(m5, 9), "Credit Card"),
    makeTx("tx-m5-exp-5", "Monthly Bills", 1800, "expense", "Bills", dayInMonth(m5, 5), "UPI"),
    makeTx("tx-m5-exp-6", "Entertainment", 800, "expense", "Entertainment", dayInMonth(m5, 22), "UPI"),
    makeTx("tx-m5-exp-7", "Other Living Costs", 2500, "expense", "Other", dayInMonth(m5, 2), "Bank Transfer"),
  ];

  const budgets = [
    {
      id: "bud-food",
      user_id: DEMO_USER_ID,
      name: "Monthly Food Budget",
      category: "Food",
      amount: 5000,
      start_date: monthStart,
      end_date: monthEnd,
      alert_threshold: 80,
      warning_threshold: 70,
      critical_threshold: 90,
      created_at: `${monthStart}T00:00:00.000Z`,
    },
    {
      id: "bud-transport",
      user_id: DEMO_USER_ID,
      name: "Transportation Cap",
      category: "Transportation",
      amount: 2500,
      start_date: monthStart,
      end_date: monthEnd,
      alert_threshold: 75,
      warning_threshold: 70,
      critical_threshold: 90,
      created_at: `${monthStart}T00:00:00.000Z`,
    },
    {
      id: "bud-shopping",
      user_id: DEMO_USER_ID,
      name: "Shopping & Gear",
      category: "Shopping",
      amount: 3200,
      start_date: monthStart,
      end_date: monthEnd,
      alert_threshold: 85,
      warning_threshold: 70,
      critical_threshold: 90,
      created_at: `${monthStart}T00:00:00.000Z`,
    },
    {
      id: "bud-edu",
      user_id: DEMO_USER_ID,
      name: "Learning & Courses",
      category: "Education",
      amount: 3000,
      start_date: monthStart,
      end_date: monthEnd,
      alert_threshold: 80,
      warning_threshold: 70,
      critical_threshold: 90,
      created_at: `${monthStart}T00:00:00.000Z`,
    },
    {
      id: "bud-bills",
      user_id: DEMO_USER_ID,
      name: "Bills & Utilities",
      category: "Bills",
      amount: 2500,
      start_date: monthStart,
      end_date: monthEnd,
      alert_threshold: 80,
      warning_threshold: 70,
      critical_threshold: 90,
      created_at: `${monthStart}T00:00:00.000Z`,
    },
    {
      id: "bud-ent",
      user_id: DEMO_USER_ID,
      name: "Entertainment",
      category: "Entertainment",
      amount: 1500,
      start_date: monthStart,
      end_date: monthEnd,
      alert_threshold: 75,
      warning_threshold: 70,
      critical_threshold: 90,
      created_at: `${monthStart}T00:00:00.000Z`,
    },
    // Historical budget for prior month
    {
      id: "bud-food-prev",
      user_id: DEMO_USER_ID,
      name: "Food Budget (Last Month)",
      category: "Food",
      amount: 4500,
      start_date: prevStart,
      end_date: prevEnd,
      alert_threshold: 80,
      warning_threshold: 70,
      critical_threshold: 90,
      created_at: `${prevStart}T00:00:00.000Z`,
    },
  ];

  const savingsGoals = [
    {
      id: "goal-laptop",
      user_id: DEMO_USER_ID,
      name: "Buy a Laptop",
      target_amount: 60000,
      current_amount: 15000,
      target_date: format(addDays(referenceDate, 180), "yyyy-MM-dd"),
      description: "Upgrade to a lightweight ultrabook for development & coursework.",
      icon: "laptop",
      created_at: `${monthStart}T00:00:00.000Z`,
    },
    {
      id: "goal-emergency",
      user_id: DEMO_USER_ID,
      name: "Emergency Fund",
      target_amount: 50000,
      current_amount: 32500,
      target_date: format(addDays(referenceDate, 120), "yyyy-MM-dd"),
      description: "3 months of essential living expenses kept liquid.",
      icon: "shield",
      created_at: `${prevStart}T00:00:00.000Z`,
    },
    {
      id: "goal-trip",
      user_id: DEMO_USER_ID,
      name: "Goa Graduation Trip",
      target_amount: 20000,
      current_amount: 12000,
      target_date: format(addDays(referenceDate, 90), "yyyy-MM-dd"),
      description: "Travel, stay, and activities budget for the semester break.",
      icon: "plane",
      created_at: `${prevStart}T00:00:00.000Z`,
    },
  ];

  const goalContributions = [
    {
      id: "gc-1",
      goal_id: "goal-laptop",
      user_id: DEMO_USER_ID,
      amount: 10000,
      contribution_date: dayInMonth(m1, 20),
      note: "Initial laptop savings transfer",
      created_at: `${dayInMonth(m1, 20)}T10:00:00.000Z`,
    },
    {
      id: "gc-2",
      goal_id: "goal-laptop",
      user_id: DEMO_USER_ID,
      amount: 5000,
      contribution_date: dayInMonth(m0, 12),
      note: "From freelance UI audit",
      created_at: `${dayInMonth(m0, 12)}T10:00:00.000Z`,
    },
    {
      id: "gc-3",
      goal_id: "goal-emergency",
      user_id: DEMO_USER_ID,
      amount: 32500,
      contribution_date: dayInMonth(m2, 25),
      note: "Accumulated emergency reserve",
      created_at: `${dayInMonth(m2, 25)}T10:00:00.000Z`,
    },
    {
      id: "gc-4",
      goal_id: "goal-trip",
      user_id: DEMO_USER_ID,
      amount: 12000,
      contribution_date: dayInMonth(m1, 15),
      note: "Monthly trip set-aside",
      created_at: `${dayInMonth(m1, 15)}T10:00:00.000Z`,
    },
  ];

  const recurringPayments = [
    {
      id: "rec-netflix",
      user_id: DEMO_USER_ID,
      name: "Netflix Standard Plan",
      amount: 499,
      frequency: "monthly" as const,
      category: "Entertainment",
      next_payment_date: format(addDays(referenceDate, 2), "yyyy-MM-dd"),
      payment_method: "Credit Card" as const,
      reminder_enabled: true,
      reminder_days_before: 5,
      is_active: true,
      last_paid_date: dayInMonth(m1, 22),
      created_at: `${prevStart}T00:00:00.000Z`,
    },
    {
      id: "rec-spotify",
      user_id: DEMO_USER_ID,
      name: "Spotify Student",
      amount: 119,
      frequency: "monthly" as const,
      category: "Entertainment",
      next_payment_date: format(addDays(referenceDate, 9), "yyyy-MM-dd"),
      payment_method: "UPI" as const,
      reminder_enabled: true,
      reminder_days_before: 3,
      is_active: true,
      last_paid_date: dayInMonth(m1, 28),
      created_at: `${prevStart}T00:00:00.000Z`,
    },
    {
      id: "rec-internet",
      user_id: DEMO_USER_ID,
      name: "Airtel Fiber Broadband",
      amount: 999,
      frequency: "monthly" as const,
      category: "Bills",
      next_payment_date: format(addDays(referenceDate, 14), "yyyy-MM-dd"),
      payment_method: "UPI" as const,
      reminder_enabled: true,
      reminder_days_before: 3,
      is_active: true,
      last_paid_date: dayInMonth(m0, 5),
      created_at: `${prevStart}T00:00:00.000Z`,
    },
    {
      id: "rec-mobile",
      user_id: DEMO_USER_ID,
      name: "Mobile Recharge Plan",
      amount: 1199,
      frequency: "quarterly" as const,
      category: "Bills",
      next_payment_date: format(addDays(referenceDate, 36), "yyyy-MM-dd"),
      payment_method: "UPI" as const,
      reminder_enabled: true,
      reminder_days_before: 5,
      is_active: true,
      last_paid_date: dayInMonth(m2, 7),
      created_at: `${prevStart}T00:00:00.000Z`,
    },
    {
      id: "rec-cloud",
      user_id: DEMO_USER_ID,
      name: "Cloud Storage & Domain",
      amount: 2400,
      frequency: "yearly" as const,
      category: "Education",
      next_payment_date: format(addDays(referenceDate, 95), "yyyy-MM-dd"),
      payment_method: "Credit Card" as const,
      reminder_enabled: true,
      reminder_days_before: 7,
      is_active: true,
      last_paid_date: null,
      created_at: `${prevStart}T00:00:00.000Z`,
    },
    {
      id: "rec-gym-paused",
      user_id: DEMO_USER_ID,
      name: "Old Streaming Add-on",
      amount: 299,
      frequency: "monthly" as const,
      category: "Entertainment",
      next_payment_date: format(addDays(referenceDate, 18), "yyyy-MM-dd"),
      payment_method: "Debit Card" as const,
      reminder_enabled: false,
      reminder_days_before: 3,
      is_active: false,
      last_paid_date: dayInMonth(m2, 15),
      created_at: `${prevStart}T00:00:00.000Z`,
    },
  ];

  return {
    profile: {
      id: DEMO_USER_ID,
      full_name: "Aarav Sharma (Demo)",
      email: "demo@spendwise.app",
      avatar_url: null,
      created_at: `${format(startOfMonth(m5), "yyyy-MM-dd")}T00:00:00.000Z`,
    },
    preferences: {
      user_id: DEMO_USER_ID,
      currency: "INR",
      theme: "dark",
      date_format: "DD MMM YYYY",
      budget_start_day: 1,
      opening_balance: 12500,
      notification_preferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
      created_at: `${format(startOfMonth(m5), "yyyy-MM-dd")}T00:00:00.000Z`,
    },
    transactions,
    budgets,
    savingsGoals,
    goalContributions,
    recurringPayments,
    notifications: [
      {
        id: "notif-welcome",
        user_id: DEMO_USER_ID,
        title: "Demo Mode Active",
        message:
          "You are exploring SpendWise with sample INR data stored locally in your browser. Configure Supabase credentials to enable live accounts and PostgreSQL sync.",
        kind: "info",
        dedupe_key: "demo-welcome",
        is_read: false,
        created_at: referenceDate.toISOString(),
      },
      {
        id: "notif-report",
        user_id: DEMO_USER_ID,
        title: "Monthly report available",
        message: "Your financial summary for last month is ready to preview and export as CSV or PDF.",
        kind: "success",
        dedupe_key: "monthly-report-prev",
        is_read: false,
        created_at: subMonths(referenceDate, 0).toISOString(),
      },
    ],
  };
}
