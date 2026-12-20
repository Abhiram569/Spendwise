export type TransactionType = "income" | "expense";

export type PaymentMethod =
  | "Cash"
  | "UPI"
  | "Debit Card"
  | "Credit Card"
  | "Bank Transfer"
  | "Other";

export type RecurringFrequency =
  | "daily"
  | "weekly"
  | "monthly"
  | "quarterly"
  | "yearly";

export type CurrencyCode =
  | "INR"
  | "USD"
  | "EUR"
  | "GBP"
  | "JPY"
  | "CAD"
  | "AUD";

export type DateFormatOption =
  | "DD MMM YYYY"
  | "YYYY-MM-DD"
  | "DD/MM/YYYY"
  | "MM/DD/YYYY";

export type ThemeOption = "dark" | "light" | "system";

export type NotificationKind = "info" | "warning" | "danger" | "success";

export interface NotificationPreferences {
  budgetAlerts: boolean;
  recurringReminders: boolean;
  goalMilestones: boolean;
  monthlyReports: boolean;
  browserNotifications: boolean;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  created_at: string;
  updated_at?: string;
}

export interface UserPreferences {
  user_id: string;
  currency: CurrencyCode;
  theme: ThemeOption;
  date_format: DateFormatOption;
  budget_start_day: number;
  opening_balance: number;
  notification_preferences: NotificationPreferences;
  created_at: string;
  updated_at?: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  transaction_date: string; // YYYY-MM-DD
  payment_method: PaymentMethod;
  notes: string | null;
  recurring_payment_id?: string | null;
  recurring_occurrence_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: string;
  user_id: string;
  name: string;
  category: string;
  amount: number;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  alert_threshold: number;
  warning_threshold: number;
  critical_threshold: number;
  created_at: string;
  updated_at?: string;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null; // YYYY-MM-DD
  description: string | null;
  icon: string;
  created_at: string;
  updated_at?: string;
}

export interface GoalContribution {
  id: string;
  goal_id: string;
  user_id: string;
  amount: number;
  contribution_date: string; // YYYY-MM-DD
  note: string | null;
  created_at: string;
}

export interface RecurringPayment {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  frequency: RecurringFrequency;
  category: string;
  next_payment_date: string; // YYYY-MM-DD
  payment_method: PaymentMethod;
  reminder_enabled: boolean;
  reminder_days_before: number;
  is_active: boolean;
  last_paid_date: string | null;
  created_at: string;
  updated_at?: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  kind: NotificationKind;
  dedupe_key: string | null;
  is_read: boolean;
  created_at: string;
}

export type AppMode = "supabase" | "demo";

export interface SpendWiseDataset {
  profile: Profile;
  preferences: UserPreferences;
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  goalContributions: GoalContribution[];
  recurringPayments: RecurringPayment[];
  notifications: AppNotification[];
}
