import type {
  CurrencyCode,
  DateFormatOption,
  NotificationPreferences,
  PaymentMethod,
  RecurringFrequency,
} from "@/types/domain";

export const APP_NAME = "SpendWise";
export const APP_TAGLINE = "Understand your money. Control your future.";

export const EXPENSE_CATEGORIES = [
  "Food",
  "Transportation",
  "Shopping",
  "Entertainment",
  "Education",
  "Healthcare",
  "Bills",
  "Housing",
  "Travel",
  "Other",
] as const;

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Scholarship",
  "Investments",
  "Gift",
  "Refund",
  "Other",
] as const;

export const ALL_CATEGORIES = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES.filter(
    (c) => !(EXPENSE_CATEGORIES as readonly string[]).includes(c),
  ),
] as const;

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  "UPI",
  "Debit Card",
  "Credit Card",
  "Bank Transfer",
  "Cash",
  "Other",
] as const;

export const RECURRING_FREQUENCIES: readonly {
  value: RecurringFrequency;
  label: string;
  monthlyMultiplier: number;
  yearlyMultiplier: number;
}[] = [
  { value: "daily", label: "Daily", monthlyMultiplier: 30, yearlyMultiplier: 365 },
  { value: "weekly", label: "Weekly", monthlyMultiplier: 52 / 12, yearlyMultiplier: 52 },
  { value: "monthly", label: "Monthly", monthlyMultiplier: 1, yearlyMultiplier: 12 },
  { value: "quarterly", label: "Quarterly", monthlyMultiplier: 1 / 3, yearlyMultiplier: 4 },
  { value: "yearly", label: "Yearly", monthlyMultiplier: 1 / 12, yearlyMultiplier: 1 },
] as const;

export const CURRENCIES: readonly {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}[] = [
  { code: "INR", symbol: "₹", label: "Indian Rupee (INR)", locale: "en-IN" },
  { code: "USD", symbol: "$", label: "US Dollar (USD)", locale: "en-US" },
  { code: "EUR", symbol: "€", label: "Euro (EUR)", locale: "en-IE" },
  { code: "GBP", symbol: "£", label: "British Pound (GBP)", locale: "en-GB" },
  { code: "JPY", symbol: "¥", label: "Japanese Yen (JPY)", locale: "ja-JP" },
  { code: "CAD", symbol: "C$", label: "Canadian Dollar (CAD)", locale: "en-CA" },
  { code: "AUD", symbol: "A$", label: "Australian Dollar (AUD)", locale: "en-AU" },
] as const;

export const DATE_FORMATS: readonly DateFormatOption[] = [
  "DD MMM YYYY",
  "YYYY-MM-DD",
  "DD/MM/YYYY",
  "MM/DD/YYYY",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Food: "#8B7CFF",
  Transportation: "#27C98B",
  Shopping: "#F4B860",
  Entertainment: "#F16C78",
  Education: "#5AA9FF",
  Healthcare: "#3DD6C6",
  Bills: "#C084FC",
  Housing: "#FB923C",
  Travel: "#38BDF8",
  Salary: "#27C98B",
  Freelance: "#8B7CFF",
  Scholarship: "#5AA9FF",
  Investments: "#3DD6C6",
  Gift: "#F4B860",
  Refund: "#A3E635",
  Other: "#9AA3B2",
};

export const GOAL_ICONS = [
  { value: "laptop", label: "Laptop" },
  { value: "plane", label: "Travel" },
  { value: "shield", label: "Emergency Fund" },
  { value: "home", label: "Home" },
  { value: "graduation-cap", label: "Education" },
  { value: "car", label: "Vehicle" },
  { value: "smartphone", label: "Gadget" },
  { value: "target", label: "General Goal" },
] as const;

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  budgetAlerts: true,
  recurringReminders: true,
  goalMilestones: true,
  monthlyReports: true,
  browserNotifications: false,
};

export const DEMO_MODE_COOKIE = "spendwise_demo_mode";
export const DEMO_STORAGE_KEY = "spendwise_demo_dataset_v1";
export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000001";
