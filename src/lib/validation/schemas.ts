import { z } from "zod";
import {
  CURRENCIES,
  DATE_FORMATS,
  PAYMENT_METHODS,
  RECURRING_FREQUENCIES,
} from "@/lib/constants";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const isoDateSchema = z
  .string()
  .regex(isoDateRegex, "Please enter a valid date (YYYY-MM-DD)");

const currencyCodes = CURRENCIES.map((c) => c.code) as [string, ...string[]];
const freqValues = RECURRING_FREQUENCIES.map((f) => f.value) as [
  string,
  ...string[],
];
const paymentValues = PAYMENT_METHODS as unknown as [string, ...string[]];

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(120, "Full name is too long"),
    email: z.string().trim().email("Please enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must include at least one uppercase letter")
      .regex(/[a-z]/, "Password must include at least one lowercase letter")
      .regex(/[0-9]/, "Password must include at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must include at least one uppercase letter")
      .regex(/[a-z]/, "Password must include at least one lowercase letter")
      .regex(/[0-9]/, "Password must include at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const transactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(200, "Description must be 200 characters or fewer"),
  amount: z
    .number({ error: "Amount must be a valid number" })
    .finite("Amount must be a valid number")
    .positive("Amount must be greater than zero")
    .max(999999999, "Amount exceeds supported maximum"),
  category: z.string().trim().min(1, "Category is required").max(60),
  transaction_date: isoDateSchema,
  payment_method: z.enum(paymentValues),
  notes: z
    .string()
    .trim()
    .max(1000, "Notes must be 1000 characters or fewer")
    .optional()
    .or(z.literal("")),
});

export const budgetSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Budget name is required")
      .max(120, "Budget name is too long"),
    category: z.string().trim().min(1, "Category is required").max(60),
    amount: z
      .number({ error: "Budget amount must be a valid number" })
      .finite("Budget amount must be a valid number")
      .positive("Budget amount must be greater than zero")
      .max(999999999, "Amount exceeds supported maximum"),
    start_date: isoDateSchema,
    end_date: isoDateSchema,
    alert_threshold: z.number().int().min(1).max(100),
    warning_threshold: z.number().int().min(1).max(100),
    critical_threshold: z.number().int().min(1).max(100),
  })
  .refine((data) => data.end_date >= data.start_date, {
    message: "End date must be on or after start date",
    path: ["end_date"],
  })
  .refine((data) => data.warning_threshold <= data.critical_threshold, {
    message: "Warning threshold must be less than or equal to critical threshold",
    path: ["warning_threshold"],
  });

export const savingsGoalSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Goal name is required")
    .max(120, "Goal name is too long"),
  target_amount: z
    .number({ error: "Target amount must be a valid number" })
    .finite()
    .positive("Target amount must be greater than zero")
    .max(999999999),
  current_amount: z
    .number({ error: "Current amount must be a valid number" })
    .finite()
    .min(0, "Current amount cannot be negative")
    .max(999999999),
  target_date: isoDateSchema.optional().or(z.literal("")),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  icon: z.string().trim().min(1).max(40),
});

export const goalContributionSchema = z.object({
  goal_id: z.string().min(1, "Goal is required"),
  amount: z
    .number({ error: "Contribution amount must be a valid number" })
    .finite()
    .positive("Contribution amount must be greater than zero")
    .max(999999999),
  contribution_date: isoDateSchema,
  note: z.string().trim().max(300).optional().or(z.literal("")),
  record_as_expense: z.boolean(),
  payment_method: z.enum(paymentValues),
});

export const recurringPaymentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Payment name is required")
    .max(120, "Payment name is too long"),
  amount: z
    .number({ error: "Amount must be a valid number" })
    .finite()
    .positive("Amount must be greater than zero")
    .max(999999999),
  frequency: z.enum(freqValues),
  category: z.string().trim().min(1, "Category is required").max(60),
  next_payment_date: isoDateSchema,
  payment_method: z.enum(paymentValues),
  reminder_enabled: z.boolean(),
  reminder_days_before: z.number().int().min(0).max(30),
  is_active: z.boolean(),
});

export const profileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120),
  avatar_url: z
    .string()
    .trim()
    .url("Please enter a valid URL")
    .optional()
    .or(z.literal("")),
});

export const preferencesSchema = z.object({
  currency: z.enum(currencyCodes),
  theme: z.enum(["dark", "light", "system"]),
  date_format: z.enum(DATE_FORMATS as unknown as [string, ...string[]]),
  budget_start_day: z.number().int().min(1).max(28),
  opening_balance: z.number().finite().min(-999999999).max(999999999),
  notification_preferences: z.object({
    budgetAlerts: z.boolean(),
    recurringReminders: z.boolean(),
    goalMilestones: z.boolean(),
    monthlyReports: z.boolean(),
    browserNotifications: z.boolean(),
  }),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type TransactionInput = z.infer<typeof transactionSchema>;
export type BudgetInput = z.infer<typeof budgetSchema>;
export type SavingsGoalInput = z.infer<typeof savingsGoalSchema>;
export type GoalContributionInput = z.infer<typeof goalContributionSchema>;
export type RecurringPaymentInput = z.infer<typeof recurringPaymentSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
