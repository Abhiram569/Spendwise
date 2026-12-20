"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  BarChart3,
  Bell,
  CheckCheck,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PiggyBank,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Settings,
  Sun,
  TrendingUp,
  User,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { SpendWiseLogo } from "@/components/brand/logo";
import { useSpendWise } from "@/components/providers/spendwise-provider";
import { TransactionModal } from "@/components/transactions/transaction-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { formatDisplayDate } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { cn, getInitials } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: Wallet },
  { href: "/budgets", label: "Budgets", icon: BarChart3 },
  { href: "/analytics", label: "Analytics", icon: TrendingUp },
  { href: "/goals", label: "Savings Goals", icon: PiggyBank },
  { href: "/recurring", label: "Recurring Payments", icon: Repeat },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/transactions": "Transactions",
  "/budgets": "Budgets",
  "/analytics": "Analytics",
  "/goals": "Savings Goals",
  "/recurring": "Recurring Payments",
  "/reports": "Reports",
  "/settings": "Settings",
  "/profile": "Profile",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const {
    mode,
    profile,
    preferences,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
    exitDemoMode,
    globalSearch,
    setGlobalSearch,
    isQuickAddOpen,
    setIsQuickAddOpen,
  } = useSpendWise();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const currentTitle =
    PAGE_TITLES[pathname] ??
    Object.entries(PAGE_TITLES).find(([k]) => pathname.startsWith(`${k}/`))?.[1] ??
    "SpendWise";

  const todayFormatted = formatDisplayDate(
    new Date().toISOString().slice(0, 10),
    preferences.date_format,
  );

  const handleLogout = async () => {
    try {
      if (mode === "supabase" && isSupabaseConfigured()) {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
      exitDemoMode();
      toast.success("Signed out of SpendWise.");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out. Please try again.");
    }
  };

  const handleResetDemo = async () => {
    await resetDemoData();
    toast.success("Demo data reset to default sample dataset.");
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pathname !== "/transactions") {
      router.push("/transactions");
    }
  };

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
      {NAV_ITEMS.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-[var(--accent-primary)]/14 text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]",
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] lg:flex lg:sticky lg:top-0 lg:h-screen">
        <div className="flex h-16 items-center border-b border-[var(--border-subtle)] px-5">
          <Link href="/dashboard">
            <SpendWiseLogo />
          </Link>
        </div>

        {renderSidebarLinks()}

        <div className="border-t border-[var(--border-subtle)] p-4">
          <Button
            className="w-full"
            onClick={() => setIsQuickAddOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </Button>
          <p className="mt-3 text-center text-[11px] text-[var(--text-secondary)]">
            Currency: <span className="font-medium text-[var(--text-primary)]">{preferences.currency}</span>
            {" • "}
            {preferences.date_format}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-5">
              <SpendWiseLogo />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            {renderSidebarLinks(() => setMobileOpen(false))}
            <div className="border-t border-[var(--border-subtle)] p-4">
              <Button
                className="w-full"
                onClick={() => {
                  setMobileOpen(false);
                  setIsQuickAddOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Transaction
              </Button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
                {currentTitle}
              </h1>
              <p className="hidden text-[11px] text-[var(--text-secondary)] sm:block">
                {todayFormatted}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="relative hidden max-w-xs flex-1 md:block"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <Input
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search transactions..."
              aria-label="Search transactions"
              className="h-9 rounded-xl pl-9 text-xs"
            />
          </form>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => setIsQuickAddOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Add
            </Button>

            {/* Theme toggle */}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle color theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {mounted && theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </Button>

            {/* Notifications Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open notifications"
                  className="relative"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 ? (
                    <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-[var(--status-danger)]" />
                  ) : null}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5">
                  <span className="text-xs font-semibold">
                    Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                  </span>
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => void markAllNotificationsRead()}
                      className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      <CheckCheck className="h-3 w-3" />
                      Mark all read
                    </button>
                  ) : null}
                </div>
                <div className="max-h-80 overflow-y-auto p-1.5">
                  {notifications.length === 0 ? (
                    <p className="px-3 py-6 text-center text-xs text-[var(--text-secondary)]">
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (!n.is_read) void markNotificationRead(n.id);
                        }}
                        className={cn(
                          "mb-1 flex w-full flex-col items-start rounded-lg px-3 py-2 text-left transition-colors hover:bg-[var(--bg-elevated)] cursor-pointer",
                          !n.is_read && "bg-[var(--accent-primary)]/8",
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {n.title}
                          </span>
                          <Badge
                            variant={
                              n.kind === "danger"
                                ? "danger"
                                : n.kind === "warning"
                                  ? "warning"
                                  : n.kind === "success"
                                    ? "success"
                                    : "default"
                            }
                            className="px-1.5 py-0 text-[10px]"
                          >
                            {n.is_read ? "Read" : "New"}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                          {n.message}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open profile menu"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-primary)]/15 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-primary)]/25 cursor-pointer"
                >
                  {getInitials(profile?.full_name ?? "SpendWise")}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {profile?.full_name ?? "SpendWise User"}
                  </p>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    {profile?.email ?? ""}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <User className="h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings">
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                {mode === "demo" ? (
                  <DropdownMenuItem onClick={() => void handleResetDemo()}>
                    <RotateCcw className="h-4 w-4" />
                    Reset Demo Data
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void handleLogout()}
                  className="text-[var(--status-danger)] focus:text-[var(--status-danger)]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Clearly-labelled Demo Mode Banner */}
        {mode === "demo" ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--status-warning)]/30 bg-[var(--status-warning)]/10 px-4 py-2 text-xs sm:px-6">
            <div className="flex items-center gap-2 text-[var(--status-warning)]">
              <FlaskConical className="h-3.5 w-3.5 shrink-0" />
              <span>
                <strong className="font-semibold">Development / Demo Mode</strong>{" "}
                — Showing isolated sample INR data stored in your browser. Configure
                Supabase env vars for live authentication and PostgreSQL persistence.
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-[11px] text-[var(--status-warning)] hover:bg-[var(--status-warning)]/15"
              onClick={() => void handleResetDemo()}
            >
              <RotateCcw className="h-3 w-3" />
              Reset Sample Data
            </Button>
          </div>
        ) : null}

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>

      {/* Global Quick Add Transaction Modal */}
      <TransactionModal
        open={isQuickAddOpen}
        onOpenChange={setIsQuickAddOpen}
      />
    </div>
  );
}
