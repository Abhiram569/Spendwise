"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Bell,
  Download,
  Loader2,
  LogOut,
  RotateCcw,
  Shield,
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
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CURRENCIES, DATE_FORMATS } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";
import { buildTransactionsCsv, downloadCsv } from "@/lib/reports";
import { createClient } from "@/lib/supabase/client";
import {
  preferencesSchema,
  resetPasswordSchema,
  type PreferencesInput,
} from "@/lib/validation/schemas";
import type { z } from "zod";

type PasswordChangeInput = z.infer<typeof resetPasswordSchema>;

export default function SettingsPage() {
  const router = useRouter();
  const { setTheme } = useTheme();
  const {
    mode,
    profile,
    preferences,
    transactions,
    budgets,
    savingsGoals,
    recurringPayments,
    updatePreferences,
    deleteAllFinancialRecords,
    resetDemoData,
    exitDemoMode,
  } = useSpendWise();

  const [clearConfirmOpen, setClearConfirmOpen] = React.useState(false);

  const prefsForm = useForm<PreferencesInput>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      currency: preferences.currency,
      theme: preferences.theme,
      date_format: preferences.date_format,
      budget_start_day: preferences.budget_start_day,
      opening_balance: preferences.opening_balance,
      notification_preferences: preferences.notification_preferences,
    },
  });

  const pwForm = useForm<PasswordChangeInput>({
    resolver: zodResolver(resetPasswordSchema),
  });

  React.useEffect(() => {
    prefsForm.reset({
      currency: preferences.currency,
      theme: preferences.theme,
      date_format: preferences.date_format,
      budget_start_day: preferences.budget_start_day,
      opening_balance: preferences.opening_balance,
      notification_preferences: preferences.notification_preferences,
    });
  }, [preferences, prefsForm]);

  const onSavePrefs = async (values: PreferencesInput) => {
    try {
      await updatePreferences(values);
      if (values.theme !== "system") {
        setTheme(values.theme);
      }
      toast.success("Preferences saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save preferences.");
    }
  };

  const handleBrowserNotificationToggle = async (checked: boolean) => {
    if (checked && typeof window !== "undefined" && "Notification" in window) {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        toast.warning(
          "Browser notification permission was denied. In-app alerts remain active.",
        );
        prefsForm.setValue("notification_preferences.browserNotifications", false);
        return;
      }
      toast.success("Browser notifications enabled.");
    } else if (checked) {
      toast.warning("Your browser does not support desktop notifications.");
      return;
    }
    prefsForm.setValue("notification_preferences.browserNotifications", checked);
  };

  const onChangePassword = async (values: PasswordChangeInput) => {
    if (mode !== "supabase" || !isSupabaseConfigured()) {
      toast.info(
        "Password changes are available when connected to Supabase Auth.",
      );
      return;
    }
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      pwForm.reset();
      toast.success("Password updated successfully.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update password.");
    }
  };

  const handleExportPersonalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mode,
      profile,
      preferences,
      transactions,
      budgets,
      savingsGoals,
      recurringPayments,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `spendwise-personal-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Personal data JSON exported.");
  };

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(transactions, preferences.date_format);
    downloadCsv(csv, `spendwise-all-transactions.csv`);
    toast.success("Transactions CSV exported.");
  };

  const handleClearRecords = async () => {
    try {
      await deleteAllFinancialRecords();
      toast.success("All financial records deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete records.");
    } finally {
      setClearConfirmOpen(false);
    }
  };

  const handleLogout = async () => {
    if (mode === "supabase" && isSupabaseConfigured()) {
      await createClient().auth.signOut();
    }
    exitDemoMode();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Settings</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Manage currency, formatting, notifications, security, and personal data exports.
        </p>
      </div>

      <Tabs defaultValue="preferences">
        <TabsList>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="data">Data &amp; Export</TabsTrigger>
        </TabsList>

        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle>Regional &amp; Display Preferences</CardTitle>
              <CardDescription>
                INR (₹) is the default currency. Changing currency updates display formatting without silently converting historical amounts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={prefsForm.handleSubmit(onSavePrefs)}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="pref-currency">Default Currency</Label>
                    <SelectField id="pref-currency" {...prefsForm.register("currency")}>
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.symbol} — {c.label}
                        </option>
                      ))}
                    </SelectField>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pref-date">Date Format</Label>
                    <SelectField id="pref-date" {...prefsForm.register("date_format")}>
                      {DATE_FORMATS.map((fmt) => (
                        <option key={fmt} value={fmt}>
                          {fmt}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="pref-theme">Theme</Label>
                    <SelectField id="pref-theme" {...prefsForm.register("theme")}>
                      <option value="dark">Dark (Default)</option>
                      <option value="light">Light</option>
                      <option value="system">System</option>
                    </SelectField>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pref-start">Monthly Budget Start Day</Label>
                    <Input
                      id="pref-start"
                      type="number"
                      min="1"
                      max="28"
                      {...prefsForm.register("budget_start_day", { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pref-bal">Opening Balance</Label>
                    <Input
                      id="pref-bal"
                      type="number"
                      step="0.01"
                      {...prefsForm.register("opening_balance", { valueAsNumber: true })}
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Total Balance is calculated as <strong>Opening Balance + net transactions</strong> so your account balance stays accurate.
                </p>

                <Button type="submit" disabled={prefsForm.formState.isSubmitting}>
                  {prefsForm.formState.isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Save Preferences
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[var(--accent-primary)]" />
                <CardTitle>Notification Preferences</CardTitle>
              </div>
              <CardDescription>
                In-app notifications are generated deterministically from your budgets, recurring bills, and savings goals.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={prefsForm.handleSubmit(onSavePrefs)}
                className="space-y-4"
              >
                {[
                  {
                    key: "budgetAlerts" as const,
                    label: "Budget threshold alerts",
                    desc: "Notify when spending approaches or exceeds configured budget limits.",
                  },
                  {
                    key: "recurringReminders" as const,
                    label: "Upcoming recurring payment reminders",
                    desc: "Highlight subscriptions and bills approaching their due date.",
                  },
                  {
                    key: "goalMilestones" as const,
                    label: "Savings goal achievements",
                    desc: "Celebrate when a goal reaches its target amount.",
                  },
                  {
                    key: "monthlyReports" as const,
                    label: "Monthly report availability",
                    desc: "Remind you when last month's summary is ready to export.",
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-[var(--text-secondary)]">{item.desc}</p>
                    </div>
                    <Switch
                      checked={prefsForm.watch(`notification_preferences.${item.key}`)}
                      onCheckedChange={(v) =>
                        prefsForm.setValue(`notification_preferences.${item.key}`, v)
                      }
                    />
                  </div>
                ))}

                <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3.5">
                  <div>
                    <p className="text-sm font-medium">
                      Optional Browser Notifications
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Requests explicit browser permission for desktop alerts. No fake push notifications are simulated.
                    </p>
                  </div>
                  <Switch
                    checked={prefsForm.watch(
                      "notification_preferences.browserNotifications",
                    )}
                    onCheckedChange={(v) => void handleBrowserNotificationToggle(v)}
                  />
                </div>

                <Button type="submit" disabled={prefsForm.formState.isSubmitting}>
                  Save Notification Settings
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[var(--status-success)]" />
                <CardTitle>Change Password</CardTitle>
              </div>
              <CardDescription>
                {mode === "supabase"
                  ? "Update your Supabase Auth password securely."
                  : "Demo Mode does not store real passwords. Configure Supabase Auth to enable password management."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={pwForm.handleSubmit(onChangePassword)}
                className="max-w-md space-y-3"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="sec-pw">New Password</Label>
                  <Input
                    id="sec-pw"
                    type="password"
                    {...pwForm.register("password")}
                  />
                  {pwForm.formState.errors.password ? (
                    <p className="text-xs text-[var(--status-danger)]">
                      {pwForm.formState.errors.password.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sec-pw2">Confirm New Password</Label>
                  <Input
                    id="sec-pw2"
                    type="password"
                    {...pwForm.register("confirmPassword")}
                  />
                  {pwForm.formState.errors.confirmPassword ? (
                    <p className="text-xs text-[var(--status-danger)]">
                      {pwForm.formState.errors.confirmPassword.message}
                    </p>
                  ) : null}
                </div>
                <Button type="submit" disabled={pwForm.formState.isSubmitting}>
                  Update Password
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Session</CardTitle>
              <CardDescription>Sign out of this device.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" onClick={() => void handleLogout()}>
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="data" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Export Personal Data</CardTitle>
              <CardDescription>
                Download a copy of all your SpendWise records anytime.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={handleExportPersonalData}>
                <Download className="h-4 w-4" />
                Export Full JSON
              </Button>
              <Button variant="outline" onClick={handleExportCsv}>
                <Download className="h-4 w-4" />
                Export Transactions CSV
              </Button>
              {mode === "demo" ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    void resetDemoData();
                    toast.success("Sample demo data restored.");
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Demo Data
                </Button>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-[var(--status-danger)]/40">
            <CardHeader>
              <CardTitle className="text-[var(--status-danger)]">
                Danger Zone
              </CardTitle>
              <CardDescription>
                Permanently remove all transactions, budgets, savings goals, recurring schedules, and notifications from this workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="danger"
                onClick={() => setClearConfirmOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete All Financial Records
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AlertDialog open={clearConfirmOpen} onOpenChange={setClearConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all financial records?</AlertDialogTitle>
            <AlertDialogDescription>
              This action permanently deletes your transactions, budgets, goals,
              contributions, and recurring schedules. Export a backup first if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleClearRecords()}>
              Delete Everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
