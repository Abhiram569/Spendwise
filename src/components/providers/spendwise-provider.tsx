"use client";

import * as React from "react";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  DEMO_MODE_COOKIE,
  DEMO_STORAGE_KEY,
} from "@/lib/constants";
import {
  deriveSystemNotifications,
  getNextRecurringDate,
} from "@/lib/calculations/finance";
import { buildDemoDataset } from "@/lib/demo-data";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { generateId } from "@/lib/utils";
import type {
  AppMode,
  AppNotification,
  Budget,
  GoalContribution,
  Profile,
  RecurringPayment,
  SavingsGoal,
  SpendWiseDataset,
  Transaction,
  UserPreferences,
} from "@/types/domain";
import type {
  BudgetInput,
  GoalContributionInput,
  PreferencesInput,
  ProfileInput,
  RecurringPaymentInput,
  SavingsGoalInput,
  TransactionInput,
} from "@/lib/validation/schemas";

interface SpendWiseContextValue {
  mode: AppMode;
  loading: boolean;
  error: string | null;
  profile: Profile | null;
  preferences: UserPreferences;
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  goalContributions: GoalContribution[];
  recurringPayments: RecurringPayment[];
  notifications: AppNotification[];
  unreadCount: number;
  refresh: () => Promise<void>;
  addTransaction: (input: TransactionInput) => Promise<Transaction>;
  updateTransaction: (id: string, input: TransactionInput) => Promise<Transaction>;
  deleteTransaction: (id: string) => Promise<void>;
  addBudget: (input: BudgetInput) => Promise<Budget>;
  updateBudget: (id: string, input: BudgetInput) => Promise<Budget>;
  deleteBudget: (id: string) => Promise<void>;
  addGoal: (input: SavingsGoalInput) => Promise<SavingsGoal>;
  updateGoal: (id: string, input: SavingsGoalInput) => Promise<SavingsGoal>;
  deleteGoal: (id: string) => Promise<void>;
  addGoalContribution: (input: GoalContributionInput) => Promise<GoalContribution>;
  addRecurringPayment: (input: RecurringPaymentInput) => Promise<RecurringPayment>;
  updateRecurringPayment: (
    id: string,
    input: RecurringPaymentInput,
  ) => Promise<RecurringPayment>;
  deleteRecurringPayment: (id: string) => Promise<void>;
  confirmRecurringPayment: (
    id: string,
    paidDate: string,
  ) => Promise<{ transaction: Transaction; recurring: RecurringPayment }>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateProfile: (input: ProfileInput) => Promise<Profile>;
  updatePreferences: (input: PreferencesInput) => Promise<UserPreferences>;
  deleteAllFinancialRecords: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  exitDemoMode: () => void;
  globalSearch: string;
  setGlobalSearch: (value: string) => void;
  isQuickAddOpen: boolean;
  setIsQuickAddOpen: (open: boolean) => void;
}

const DEFAULT_PREFS: UserPreferences = {
  user_id: "",
  currency: "INR",
  theme: "dark",
  date_format: "DD MMM YYYY",
  budget_start_day: 1,
  opening_balance: 0,
  notification_preferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
  created_at: new Date().toISOString(),
};

const SpendWiseContext = React.createContext<SpendWiseContextValue | null>(null);

function hasDemoCookieClient(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((c) => c.trim() === `${DEMO_MODE_COOKIE}=1`);
}

function readDemoStorage(): SpendWiseDataset {
  if (typeof window === "undefined") return buildDemoDataset();
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SpendWiseDataset;
      if (parsed && Array.isArray(parsed.transactions)) {
        return parsed;
      }
    }
  } catch {
    // Corrupted localStorage falls back cleanly to fresh sample dataset
  }
  const seed = buildDemoDataset();
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seed));
  } catch {
    // Ignore storage quota errors
  }
  return seed;
}

function writeDemoStorage(dataset: SpendWiseDataset) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    // Ignore storage quota errors
  }
}

function mergeDerivedNotifications(
  existing: AppNotification[],
  derived: Omit<AppNotification, "id" | "is_read" | "created_at">[],
): AppNotification[] {
  const existingKeys = new Set(
    existing.map((n) => n.dedupe_key).filter((k): k is string => Boolean(k)),
  );
  const additions: AppNotification[] = [];
  for (const item of derived) {
    if (item.dedupe_key && existingKeys.has(item.dedupe_key)) continue;
    additions.push({
      ...item,
      id: generateId(),
      is_read: false,
      created_at: new Date().toISOString(),
    });
  }
  return [...additions, ...existing].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  );
}

function normalizeNumber<T extends Record<string, unknown>>(
  row: T,
  keys: (keyof T)[],
): T {
  const copy = { ...row };
  for (const k of keys) {
    if (copy[k] !== undefined && copy[k] !== null) {
      copy[k] = Number(copy[k]) as T[keyof T];
    }
  }
  return copy;
}

export function SpendWiseProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = React.useState<AppMode>("demo");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [preferences, setPreferences] = React.useState<UserPreferences>(DEFAULT_PREFS);
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [budgets, setBudgets] = React.useState<Budget[]>([]);
  const [savingsGoals, setSavingsGoals] = React.useState<SavingsGoal[]>([]);
  const [goalContributions, setGoalContributions] = React.useState<GoalContribution[]>([]);
  const [recurringPayments, setRecurringPayments] = React.useState<RecurringPayment[]>([]);
  const [notifications, setNotifications] = React.useState<AppNotification[]>([]);

  const [globalSearch, setGlobalSearch] = React.useState("");
  const [isQuickAddOpen, setIsQuickAddOpen] = React.useState(false);

  const commitDemo = React.useCallback(
    (updater: (prev: SpendWiseDataset) => SpendWiseDataset) => {
      setTransactions((prevTxs) => {
        // Not used directly; we keep a ref to avoid stale closures
        return prevTxs;
      });
      const current = readDemoStorage();
      const next = updater(current);
      const derived = deriveSystemNotifications(
        next.profile.id,
        next.budgets,
        next.transactions,
        next.savingsGoals,
        next.recurringPayments,
        next.preferences.currency,
      );
      next.notifications = mergeDerivedNotifications(next.notifications, derived);
      writeDemoStorage(next);
      setProfile(next.profile);
      setPreferences(next.preferences);
      setTransactions([...next.transactions].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date)));
      setBudgets(next.budgets);
      setSavingsGoals(next.savingsGoals);
      setGoalContributions(next.goalContributions);
      setRecurringPayments(next.recurringPayments);
      setNotifications(next.notifications);
    },
    [],
  );

  const loadSupabaseData = React.useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();
    if (userErr || !user) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    const [
      profRes,
      prefRes,
      txRes,
      budRes,
      goalRes,
      contribRes,
      recRes,
      notifRes,
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("user_preferences").select("*").eq("user_id", user.id).maybeSingle(),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("budgets")
        .select("*")
        .eq("user_id", user.id)
        .order("start_date", { ascending: false }),
      supabase
        .from("savings_goals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("goal_contributions")
        .select("*")
        .eq("user_id", user.id)
        .order("contribution_date", { ascending: false }),
      supabase
        .from("recurring_payments")
        .select("*")
        .eq("user_id", user.id)
        .order("next_payment_date", { ascending: true }),
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const firstError =
      txRes.error ||
      budRes.error ||
      goalRes.error ||
      contribRes.error ||
      recRes.error ||
      notifRes.error;
    if (firstError) {
      throw new Error(firstError.message);
    }

    const loadedProfile: Profile = profRes.data
      ? {
          id: profRes.data.id,
          full_name: profRes.data.full_name,
          email: user.email ?? "",
          avatar_url: profRes.data.avatar_url ?? null,
          created_at: profRes.data.created_at,
          updated_at: profRes.data.updated_at,
        }
      : {
          id: user.id,
          full_name:
            (user.user_metadata?.full_name as string | undefined) ??
            user.email?.split("@")[0] ??
            "SpendWise User",
          email: user.email ?? "",
          avatar_url: null,
          created_at: user.created_at,
        };

    const loadedPrefs: UserPreferences = prefRes.data
      ? {
          ...(normalizeNumber(prefRes.data as Record<string, unknown>, [
            "opening_balance",
            "budget_start_day",
          ]) as unknown as UserPreferences),
          notification_preferences: {
            ...DEFAULT_NOTIFICATION_PREFERENCES,
            ...((prefRes.data.notification_preferences as Record<string, boolean>) ?? {}),
          },
        }
      : { ...DEFAULT_PREFS, user_id: user.id };

    const loadedTxs = (txRes.data ?? []).map((r) =>
      normalizeNumber(r as Record<string, unknown>, ["amount"]) as unknown as Transaction,
    );
    const loadedBudgets = (budRes.data ?? []).map((r) =>
      normalizeNumber(r as Record<string, unknown>, [
        "amount",
        "alert_threshold",
        "warning_threshold",
        "critical_threshold",
      ]) as unknown as Budget,
    );
    const loadedGoals = (goalRes.data ?? []).map((r) =>
      normalizeNumber(r as Record<string, unknown>, [
        "target_amount",
        "current_amount",
      ]) as unknown as SavingsGoal,
    );
    const loadedContribs = (contribRes.data ?? []).map((r) =>
      normalizeNumber(r as Record<string, unknown>, ["amount"]) as unknown as GoalContribution,
    );
    const loadedRecs = (recRes.data ?? []).map((r) =>
      normalizeNumber(r as Record<string, unknown>, [
        "amount",
        "reminder_days_before",
      ]) as unknown as RecurringPayment,
    );
    const loadedNotifs = (notifRes.data ?? []) as AppNotification[];

    // Merge any newly triggered deterministic alerts and persist them safely with dedupe_key
    const derived = deriveSystemNotifications(
      user.id,
      loadedBudgets,
      loadedTxs,
      loadedGoals,
      loadedRecs,
      loadedPrefs.currency,
    );
    const existingKeys = new Set(loadedNotifs.map((n) => n.dedupe_key).filter(Boolean));
    const freshAlerts = derived.filter(
      (d) => d.dedupe_key && !existingKeys.has(d.dedupe_key),
    );
    let finalNotifs = loadedNotifs;
    if (freshAlerts.length > 0) {
      const { data: inserted } = await supabase
        .from("notifications")
        .insert(freshAlerts)
        .select();
      if (inserted && inserted.length > 0) {
        finalNotifs = [...(inserted as AppNotification[]), ...loadedNotifs];
      }
    }

    setMode("supabase");
    setProfile(loadedProfile);
    setPreferences(loadedPrefs);
    setTransactions(loadedTxs);
    setBudgets(loadedBudgets);
    setSavingsGoals(loadedGoals);
    setGoalContributions(loadedContribs);
    setRecurringPayments(loadedRecs);
    setNotifications(finalNotifs);
  }, []);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const useDemo = !isSupabaseConfigured() || hasDemoCookieClient();
      if (useDemo) {
        // Check if Supabase actually has an active user when configured
        if (isSupabaseConfigured()) {
          const supabase = createClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user && !hasDemoCookieClient()) {
            await loadSupabaseData();
            return;
          }
        }
        setMode("demo");
        const ds = readDemoStorage();
        const derived = deriveSystemNotifications(
          ds.profile.id,
          ds.budgets,
          ds.transactions,
          ds.savingsGoals,
          ds.recurringPayments,
          ds.preferences.currency,
        );
        ds.notifications = mergeDerivedNotifications(ds.notifications, derived);
        writeDemoStorage(ds);
        setProfile(ds.profile);
        setPreferences(ds.preferences);
        setTransactions(
          [...ds.transactions].sort((a, b) =>
            b.transaction_date.localeCompare(a.transaction_date),
          ),
        );
        setBudgets(ds.budgets);
        setSavingsGoals(ds.savingsGoals);
        setGoalContributions(ds.goalContributions);
        setRecurringPayments(ds.recurringPayments);
        setNotifications(ds.notifications);
      } else {
        await loadSupabaseData();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load financial data.");
    } finally {
      setLoading(false);
    }
  }, [loadSupabaseData]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  // Helper to obtain verified current user id in Supabase mode
  const requireSupabaseUser = React.useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Authentication required. Please sign in again.");
    return { supabase, user };
  }, []);

  // --- TRANSACTIONS ---
  const addTransaction = React.useCallback(
    async (input: TransactionInput): Promise<Transaction> => {
      const now = new Date().toISOString();
      if (mode === "demo") {
        const tx: Transaction = {
          id: generateId(),
          user_id: profile?.id ?? "demo",
          description: input.description,
          amount: Number(input.amount),
          type: input.type,
          category: input.category,
          transaction_date: input.transaction_date,
          payment_method: input.payment_method as Transaction["payment_method"],
          notes: input.notes ? input.notes : null,
          created_at: now,
          updated_at: now,
        };
        commitDemo((prev) => ({
          ...prev,
          transactions: [tx, ...prev.transactions],
        }));
        return tx;
      }

      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("transactions")
        .insert({
          user_id: user.id,
          description: input.description,
          amount: Number(input.amount),
          type: input.type,
          category: input.category,
          transaction_date: input.transaction_date,
          payment_method: input.payment_method,
          notes: input.notes ? input.notes : null,
        })
        .select()
        .single();
      if (err) throw new Error(err.message);
      const created = normalizeNumber(data as Record<string, unknown>, [
        "amount",
      ]) as unknown as Transaction;
      await refresh();
      return created;
    },
    [mode, profile?.id, commitDemo, requireSupabaseUser, refresh],
  );

  const updateTransaction = React.useCallback(
    async (id: string, input: TransactionInput): Promise<Transaction> => {
      const now = new Date().toISOString();
      if (mode === "demo") {
        let updatedTx!: Transaction;
        commitDemo((prev) => ({
          ...prev,
          transactions: prev.transactions.map((t) => {
            if (t.id !== id) return t;
            updatedTx = {
              ...t,
              description: input.description,
              amount: Number(input.amount),
              type: input.type,
              category: input.category,
              transaction_date: input.transaction_date,
              payment_method: input.payment_method as Transaction["payment_method"],
              notes: input.notes ? input.notes : null,
              updated_at: now,
            };
            return updatedTx;
          }),
        }));
        return updatedTx;
      }

      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("transactions")
        .update({
          description: input.description,
          amount: Number(input.amount),
          type: input.type,
          category: input.category,
          transaction_date: input.transaction_date,
          payment_method: input.payment_method,
          notes: input.notes ? input.notes : null,
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single();
      if (err) throw new Error(err.message);
      await refresh();
      return normalizeNumber(data as Record<string, unknown>, [
        "amount",
      ]) as unknown as Transaction;
    },
    [mode, commitDemo, requireSupabaseUser, refresh],
  );

  const deleteTransaction = React.useCallback(
    async (id: string): Promise<void> => {
      if (mode === "demo") {
        commitDemo((prev) => ({
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== id),
        }));
        return;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { error: err } = await supabase
        .from("transactions")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (err) throw new Error(err.message);
      await refresh();
    },
    [mode, commitDemo, requireSupabaseUser, refresh],
  );

  // --- BUDGETS ---
  const addBudget = React.useCallback(
    async (input: BudgetInput): Promise<Budget> => {
      const now = new Date().toISOString();
      if (mode === "demo") {
        const budget: Budget = {
          id: generateId(),
          user_id: profile?.id ?? "demo",
          name: input.name,
          category: input.category,
          amount: Number(input.amount),
          start_date: input.start_date,
          end_date: input.end_date,
          alert_threshold: Number(input.alert_threshold),
          warning_threshold: Number(input.warning_threshold),
          critical_threshold: Number(input.critical_threshold),
          created_at: now,
        };
        commitDemo((prev) => ({ ...prev, budgets: [budget, ...prev.budgets] }));
        return budget;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("budgets")
        .insert({
          user_id: user.id,
          name: input.name,
          category: input.category,
          amount: Number(input.amount),
          start_date: input.start_date,
          end_date: input.end_date,
          alert_threshold: Number(input.alert_threshold),
          warning_threshold: Number(input.warning_threshold),
          critical_threshold: Number(input.critical_threshold),
        })
        .select()
        .single();
      if (err) throw new Error(err.message);
      await refresh();
      return normalizeNumber(data as Record<string, unknown>, ["amount"]) as unknown as Budget;
    },
    [mode, profile?.id, commitDemo, requireSupabaseUser, refresh],
  );

  const updateBudget = React.useCallback(
    async (id: string, input: BudgetInput): Promise<Budget> => {
      if (mode === "demo") {
        let updated!: Budget;
        commitDemo((prev) => ({
          ...prev,
          budgets: prev.budgets.map((b) => {
            if (b.id !== id) return b;
            updated = {
              ...b,
              name: input.name,
              category: input.category,
              amount: Number(input.amount),
              start_date: input.start_date,
              end_date: input.end_date,
              alert_threshold: Number(input.alert_threshold),
              warning_threshold: Number(input.warning_threshold),
              critical_threshold: Number(input.critical_threshold),
            };
            return updated;
          }),
        }));
        return updated;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("budgets")
        .update({
          name: input.name,
          category: input.category,
          amount: Number(input.amount),
          start_date: input.start_date,
          end_date: input.end_date,
          alert_threshold: Number(input.alert_threshold),
          warning_threshold: Number(input.warning_threshold),
          critical_threshold: Number(input.critical_threshold),
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single();
      if (err) throw new Error(err.message);
      await refresh();
      return normalizeNumber(data as Record<string, unknown>, ["amount"]) as unknown as Budget;
    },
    [mode, commitDemo, requireSupabaseUser, refresh],
  );

  const deleteBudget = React.useCallback(
    async (id: string): Promise<void> => {
      if (mode === "demo") {
        commitDemo((prev) => ({
          ...prev,
          budgets: prev.budgets.filter((b) => b.id !== id),
        }));
        return;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { error: err } = await supabase
        .from("budgets")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (err) throw new Error(err.message);
      await refresh();
    },
    [mode, commitDemo, requireSupabaseUser, refresh],
  );

  // --- SAVINGS GOALS ---
  const addGoal = React.useCallback(
    async (input: SavingsGoalInput): Promise<SavingsGoal> => {
      const now = new Date().toISOString();
      if (mode === "demo") {
        const goal: SavingsGoal = {
          id: generateId(),
          user_id: profile?.id ?? "demo",
          name: input.name,
          target_amount: Number(input.target_amount),
          current_amount: Number(input.current_amount ?? 0),
          target_date: input.target_date ? input.target_date : null,
          description: input.description ? input.description : null,
          icon: input.icon || "target",
          created_at: now,
        };
        commitDemo((prev) => ({ ...prev, savingsGoals: [goal, ...prev.savingsGoals] }));
        return goal;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("savings_goals")
        .insert({
          user_id: user.id,
          name: input.name,
          target_amount: Number(input.target_amount),
          current_amount: Number(input.current_amount ?? 0),
          target_date: input.target_date ? input.target_date : null,
          description: input.description ? input.description : null,
          icon: input.icon || "target",
        })
        .select()
        .single();
      if (err) throw new Error(err.message);
      await refresh();
      return normalizeNumber(data as Record<string, unknown>, [
        "target_amount",
        "current_amount",
      ]) as unknown as SavingsGoal;
    },
    [mode, profile?.id, commitDemo, requireSupabaseUser, refresh],
  );

  const updateGoal = React.useCallback(
    async (id: string, input: SavingsGoalInput): Promise<SavingsGoal> => {
      if (mode === "demo") {
        let updated!: SavingsGoal;
        commitDemo((prev) => ({
          ...prev,
          savingsGoals: prev.savingsGoals.map((g) => {
            if (g.id !== id) return g;
            updated = {
              ...g,
              name: input.name,
              target_amount: Number(input.target_amount),
              current_amount: Number(input.current_amount ?? g.current_amount),
              target_date: input.target_date ? input.target_date : null,
              description: input.description ? input.description : null,
              icon: input.icon || g.icon,
            };
            return updated;
          }),
        }));
        return updated;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("savings_goals")
        .update({
          name: input.name,
          target_amount: Number(input.target_amount),
          current_amount: Number(input.current_amount),
          target_date: input.target_date ? input.target_date : null,
          description: input.description ? input.description : null,
          icon: input.icon || "target",
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single();
      if (err) throw new Error(err.message);
      await refresh();
      return normalizeNumber(data as Record<string, unknown>, [
        "target_amount",
        "current_amount",
      ]) as unknown as SavingsGoal;
    },
    [mode, commitDemo, requireSupabaseUser, refresh],
  );

  const deleteGoal = React.useCallback(
    async (id: string): Promise<void> => {
      if (mode === "demo") {
        commitDemo((prev) => ({
          ...prev,
          savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
          goalContributions: prev.goalContributions.filter((c) => c.goal_id !== id),
        }));
        return;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { error: err } = await supabase
        .from("savings_goals")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (err) throw new Error(err.message);
      await refresh();
    },
    [mode, commitDemo, requireSupabaseUser, refresh],
  );

  const addGoalContribution = React.useCallback(
    async (input: GoalContributionInput): Promise<GoalContribution> => {
      const now = new Date().toISOString();
      const amount = Number(input.amount);
      if (mode === "demo") {
        const contrib: GoalContribution = {
          id: generateId(),
          goal_id: input.goal_id,
          user_id: profile?.id ?? "demo",
          amount,
          contribution_date: input.contribution_date,
          note: input.note ? input.note : null,
          created_at: now,
        };
        commitDemo((prev) => {
          const targetGoal = prev.savingsGoals.find((g) => g.id === input.goal_id);
          const nextTxs = input.record_as_expense && targetGoal
            ? [
                {
                  id: generateId(),
                  user_id: prev.profile.id,
                  description: `Goal contribution: ${targetGoal.name}`,
                  amount,
                  type: "expense" as const,
                  category: "Other",
                  transaction_date: input.contribution_date,
                  payment_method: input.payment_method as Transaction["payment_method"],
                  notes: input.note || "Explicit transfer recorded with savings goal contribution",
                  created_at: now,
                  updated_at: now,
                },
                ...prev.transactions,
              ]
            : prev.transactions;

          return {
            ...prev,
            savingsGoals: prev.savingsGoals.map((g) =>
              g.id === input.goal_id
                ? { ...g, current_amount: Math.round((g.current_amount + amount) * 100) / 100 }
                : g,
            ),
            goalContributions: [contrib, ...prev.goalContributions],
            transactions: nextTxs,
          };
        });
        return contrib;
      }

      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("goal_contributions")
        .insert({
          goal_id: input.goal_id,
          user_id: user.id,
          amount,
          contribution_date: input.contribution_date,
          note: input.note ? input.note : null,
        })
        .select()
        .single();
      if (err) throw new Error(err.message);

      if (input.record_as_expense) {
        const goalName =
          savingsGoals.find((g) => g.id === input.goal_id)?.name ?? "Savings Goal";
        await supabase.from("transactions").insert({
          user_id: user.id,
          description: `Goal contribution: ${goalName}`,
          amount,
          type: "expense",
          category: "Other",
          transaction_date: input.contribution_date,
          payment_method: input.payment_method,
          notes: input.note || "Explicit transfer recorded with savings goal contribution",
        });
      }

      await refresh();
      return normalizeNumber(data as Record<string, unknown>, [
        "amount",
      ]) as unknown as GoalContribution;
    },
    [mode, profile?.id, commitDemo, requireSupabaseUser, savingsGoals, refresh],
  );

  // --- RECURRING PAYMENTS ---
  const addRecurringPayment = React.useCallback(
    async (input: RecurringPaymentInput): Promise<RecurringPayment> => {
      const now = new Date().toISOString();
      if (mode === "demo") {
        const rec: RecurringPayment = {
          id: generateId(),
          user_id: profile?.id ?? "demo",
          name: input.name,
          amount: Number(input.amount),
          frequency: input.frequency as RecurringPayment["frequency"],
          category: input.category,
          next_payment_date: input.next_payment_date,
          payment_method: input.payment_method as RecurringPayment["payment_method"],
          reminder_enabled: input.reminder_enabled,
          reminder_days_before: Number(input.reminder_days_before),
          is_active: input.is_active,
          last_paid_date: null,
          created_at: now,
        };
        commitDemo((prev) => ({
          ...prev,
          recurringPayments: [...prev.recurringPayments, rec].sort((a, b) =>
            a.next_payment_date.localeCompare(b.next_payment_date),
          ),
        }));
        return rec;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("recurring_payments")
        .insert({
          user_id: user.id,
          name: input.name,
          amount: Number(input.amount),
          frequency: input.frequency,
          category: input.category,
          next_payment_date: input.next_payment_date,
          payment_method: input.payment_method,
          reminder_enabled: input.reminder_enabled,
          reminder_days_before: Number(input.reminder_days_before),
          is_active: input.is_active,
        })
        .select()
        .single();
      if (err) throw new Error(err.message);
      await refresh();
      return normalizeNumber(data as Record<string, unknown>, [
        "amount",
      ]) as unknown as RecurringPayment;
    },
    [mode, profile?.id, commitDemo, requireSupabaseUser, refresh],
  );

  const updateRecurringPayment = React.useCallback(
    async (
      id: string,
      input: RecurringPaymentInput,
    ): Promise<RecurringPayment> => {
      if (mode === "demo") {
        let updated!: RecurringPayment;
        commitDemo((prev) => ({
          ...prev,
          recurringPayments: prev.recurringPayments
            .map((r) => {
              if (r.id !== id) return r;
              updated = {
                ...r,
                name: input.name,
                amount: Number(input.amount),
                frequency: input.frequency as RecurringPayment["frequency"],
                category: input.category,
                next_payment_date: input.next_payment_date,
                payment_method: input.payment_method as RecurringPayment["payment_method"],
                reminder_enabled: input.reminder_enabled,
                reminder_days_before: Number(input.reminder_days_before),
                is_active: input.is_active,
              };
              return updated;
            })
            .sort((a, b) => a.next_payment_date.localeCompare(b.next_payment_date)),
        }));
        return updated;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("recurring_payments")
        .update({
          name: input.name,
          amount: Number(input.amount),
          frequency: input.frequency,
          category: input.category,
          next_payment_date: input.next_payment_date,
          payment_method: input.payment_method,
          reminder_enabled: input.reminder_enabled,
          reminder_days_before: Number(input.reminder_days_before),
          is_active: input.is_active,
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single();
      if (err) throw new Error(err.message);
      await refresh();
      return normalizeNumber(data as Record<string, unknown>, [
        "amount",
      ]) as unknown as RecurringPayment;
    },
    [mode, commitDemo, requireSupabaseUser, refresh],
  );

  const deleteRecurringPayment = React.useCallback(
    async (id: string): Promise<void> => {
      if (mode === "demo") {
        commitDemo((prev) => ({
          ...prev,
          recurringPayments: prev.recurringPayments.filter((r) => r.id !== id),
        }));
        return;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { error: err } = await supabase
        .from("recurring_payments")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (err) throw new Error(err.message);
      await refresh();
    },
    [mode, commitDemo, requireSupabaseUser, refresh],
  );

  const confirmRecurringPayment = React.useCallback(
    async (id: string, paidDate: string) => {
      if (mode === "demo") {
        let txOut!: Transaction;
        let recOut!: RecurringPayment;
        commitDemo((prev) => {
          const target = prev.recurringPayments.find((r) => r.id === id);
          if (!target) throw new Error("Recurring payment not found.");

          // Strict idempotency check
          const existingTx = prev.transactions.find(
            (t) =>
              t.recurring_payment_id === target.id &&
              t.recurring_occurrence_date === target.next_payment_date,
          );
          if (existingTx) {
            txOut = existingTx;
            recOut = target;
            return prev;
          }

          const now = new Date().toISOString();
          txOut = {
            id: generateId(),
            user_id: prev.profile.id,
            description: target.name,
            amount: target.amount,
            type: "expense",
            category: target.category,
            transaction_date: paidDate,
            payment_method: target.payment_method,
            notes: `Confirmed from recurring schedule (${target.frequency})`,
            recurring_payment_id: target.id,
            recurring_occurrence_date: target.next_payment_date,
            created_at: now,
            updated_at: now,
          };

          recOut = {
            ...target,
            last_paid_date: paidDate,
            next_payment_date: getNextRecurringDate(
              target.next_payment_date,
              target.frequency,
            ),
          };

          return {
            ...prev,
            transactions: [txOut, ...prev.transactions],
            recurringPayments: prev.recurringPayments.map((r) =>
              r.id === id ? recOut : r,
            ),
          };
        });
        return { transaction: txOut, recurring: recOut };
      }

      const { supabase } = await requireSupabaseUser();
      const { data, error: err } = await supabase.rpc("confirm_recurring_payment", {
        p_recurring_id: id,
        p_paid_date: paidDate,
      });
      if (err) throw new Error(err.message);
      await refresh();
      const tx = normalizeNumber(data as Record<string, unknown>, [
        "amount",
      ]) as unknown as Transaction;
      const rec = recurringPayments.find((r) => r.id === id)!;
      return { transaction: tx, recurring: rec };
    },
    [mode, commitDemo, requireSupabaseUser, refresh, recurringPayments],
  );

  // --- NOTIFICATIONS ---
  const markNotificationRead = React.useCallback(
    async (id: string) => {
      if (mode === "demo") {
        commitDemo((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) =>
            n.id === id ? { ...n, is_read: true } : n,
          ),
        }));
        return;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { error: err } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", id)
        .eq("user_id", user.id);
      if (err) throw new Error(err.message);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      );
    },
    [mode, commitDemo, requireSupabaseUser],
  );

  const markAllNotificationsRead = React.useCallback(async () => {
    if (mode === "demo") {
      commitDemo((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
      }));
      return;
    }
    const { supabase, user } = await requireSupabaseUser();
    const { error: err } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false);
    if (err) throw new Error(err.message);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }, [mode, commitDemo, requireSupabaseUser]);

  // --- PROFILE & PREFERENCES ---
  const updateProfile = React.useCallback(
    async (input: ProfileInput): Promise<Profile> => {
      if (mode === "demo") {
        let updated!: Profile;
        commitDemo((prev) => {
          updated = {
            ...prev.profile,
            full_name: input.full_name,
            avatar_url: input.avatar_url ? input.avatar_url : null,
          };
          return { ...prev, profile: updated };
        });
        return updated;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          full_name: input.full_name,
          avatar_url: input.avatar_url ? input.avatar_url : null,
        })
        .select()
        .single();
      if (err) throw new Error(err.message);
      const updated: Profile = {
        id: data.id,
        full_name: data.full_name,
        email: user.email ?? "",
        avatar_url: data.avatar_url ?? null,
        created_at: data.created_at,
        updated_at: data.updated_at,
      };
      setProfile(updated);
      return updated;
    },
    [mode, commitDemo, requireSupabaseUser],
  );

  const updatePreferences = React.useCallback(
    async (input: PreferencesInput): Promise<UserPreferences> => {
      if (mode === "demo") {
        let updated!: UserPreferences;
        commitDemo((prev) => {
          updated = {
            ...prev.preferences,
            currency: input.currency as UserPreferences["currency"],
            theme: input.theme,
            date_format: input.date_format as UserPreferences["date_format"],
            budget_start_day: Number(input.budget_start_day),
            opening_balance: Number(input.opening_balance),
            notification_preferences: input.notification_preferences,
          };
          return { ...prev, preferences: updated };
        });
        return updated;
      }
      const { supabase, user } = await requireSupabaseUser();
      const { data, error: err } = await supabase
        .from("user_preferences")
        .upsert({
          user_id: user.id,
          currency: input.currency,
          theme: input.theme,
          date_format: input.date_format,
          budget_start_day: Number(input.budget_start_day),
          opening_balance: Number(input.opening_balance),
          notification_preferences: input.notification_preferences,
        })
        .select()
        .single();
      if (err) throw new Error(err.message);
      const updated = normalizeNumber(data as Record<string, unknown>, [
        "opening_balance",
        "budget_start_day",
      ]) as unknown as UserPreferences;
      setPreferences(updated);
      return updated;
    },
    [mode, commitDemo, requireSupabaseUser],
  );

  const deleteAllFinancialRecords = React.useCallback(async () => {
    if (mode === "demo") {
      commitDemo((prev) => ({
        ...prev,
        transactions: [],
        budgets: [],
        savingsGoals: [],
        goalContributions: [],
        recurringPayments: [],
        notifications: [],
      }));
      return;
    }
    const { supabase, user } = await requireSupabaseUser();
    await Promise.all([
      supabase.from("goal_contributions").delete().eq("user_id", user.id),
      supabase.from("transactions").delete().eq("user_id", user.id),
      supabase.from("budgets").delete().eq("user_id", user.id),
      supabase.from("savings_goals").delete().eq("user_id", user.id),
      supabase.from("recurring_payments").delete().eq("user_id", user.id),
      supabase.from("notifications").delete().eq("user_id", user.id),
    ]);
    await refresh();
  }, [mode, commitDemo, requireSupabaseUser, refresh]);

  const resetDemoData = React.useCallback(async () => {
    const fresh = buildDemoDataset();
    writeDemoStorage(fresh);
    setProfile(fresh.profile);
    setPreferences(fresh.preferences);
    setTransactions(
      [...fresh.transactions].sort((a, b) =>
        b.transaction_date.localeCompare(a.transaction_date),
      ),
    );
    setBudgets(fresh.budgets);
    setSavingsGoals(fresh.savingsGoals);
    setGoalContributions(fresh.goalContributions);
    setRecurringPayments(fresh.recurringPayments);
    setNotifications(fresh.notifications);
  }, []);

  const exitDemoMode = React.useCallback(() => {
    document.cookie = `${DEMO_MODE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  }, []);

  const unreadCount = React.useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications],
  );

  const value: SpendWiseContextValue = React.useMemo(
    () => ({
      mode,
      loading,
      error,
      profile,
      preferences,
      transactions,
      budgets,
      savingsGoals,
      goalContributions,
      recurringPayments,
      notifications,
      unreadCount,
      refresh,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addBudget,
      updateBudget,
      deleteBudget,
      addGoal,
      updateGoal,
      deleteGoal,
      addGoalContribution,
      addRecurringPayment,
      updateRecurringPayment,
      deleteRecurringPayment,
      confirmRecurringPayment,
      markNotificationRead,
      markAllNotificationsRead,
      updateProfile,
      updatePreferences,
      deleteAllFinancialRecords,
      resetDemoData,
      exitDemoMode,
      globalSearch,
      setGlobalSearch,
      isQuickAddOpen,
      setIsQuickAddOpen,
    }),
    [
      mode,
      loading,
      error,
      profile,
      preferences,
      transactions,
      budgets,
      savingsGoals,
      goalContributions,
      recurringPayments,
      notifications,
      unreadCount,
      refresh,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addBudget,
      updateBudget,
      deleteBudget,
      addGoal,
      updateGoal,
      deleteGoal,
      addGoalContribution,
      addRecurringPayment,
      updateRecurringPayment,
      deleteRecurringPayment,
      confirmRecurringPayment,
      markNotificationRead,
      markAllNotificationsRead,
      updateProfile,
      updatePreferences,
      deleteAllFinancialRecords,
      resetDemoData,
      exitDemoMode,
      globalSearch,
      isQuickAddOpen,
    ],
  );

  return (
    <SpendWiseContext.Provider value={value}>
      {children}
    </SpendWiseContext.Provider>
  );
}

export function useSpendWise(): SpendWiseContextValue {
  const ctx = React.useContext(SpendWiseContext);
  if (!ctx) {
    throw new Error("useSpendWise must be used within a SpendWiseProvider");
  }
  return ctx;
}
