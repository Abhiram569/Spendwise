"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AlertCircle, ArrowRight, FlaskConical, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEMO_MODE_COOKIE } from "@/lib/constants";
import { isDemoModeAllowed, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { loginSchema, type LoginInput } from "@/lib/validation/schemas";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";

  const supabaseReady = isSupabaseConfigured();
  const demoAllowed = isDemoModeAllowed();
  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const handleDemoMode = () => {
    document.cookie = `${DEMO_MODE_COOKIE}=1; Path=/; Max-Age=604800; SameSite=Lax`;
    toast.success("Entered Development / Demo Mode with sample INR data.");
    router.push(safeNext);
    router.refresh();
  };

  const onSubmit = async (values: LoginInput) => {
    setFormError(null);
    if (!supabaseReady) {
      setFormError(
        "Supabase credentials are not configured in this environment. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, or launch Demo Mode below.",
      );
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) {
        setFormError(error.message);
        return;
      }
      document.cookie = `${DEMO_MODE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
      toast.success("Welcome back to SpendWise!");
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to sign in. Please try again.",
      );
    }
  };

  return (
    <Card className="p-2 shadow-xl">
      <CardHeader>
        <CardTitle className="text-xl">Welcome back</CardTitle>
        <CardDescription>
          Sign in to access your SpendWise dashboard and financial records.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!supabaseReady ? (
          <div className="rounded-xl border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 p-3 text-xs text-[var(--status-warning)]">
            <p className="font-semibold">Development / Demo Mode Available</p>
            <p className="mt-1 text-[var(--text-secondary)]">
              Supabase environment variables are not configured yet. Launch Demo Mode
              below to test all SpendWise features with isolated sample INR data.
            </p>
          </div>
        ) : null}

        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 p-3 text-xs text-[var(--status-danger)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email address</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-xs text-[var(--status-danger)]">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-[var(--accent-primary)] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-xs text-[var(--status-danger)]">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        {demoAllowed ? (
          <>
            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-[var(--border-subtle)]" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                <span className="bg-[var(--bg-card)] px-2 text-[var(--text-secondary)]">
                  Or explore locally
                </span>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={handleDemoMode}
            >
              <FlaskConical className="h-4 w-4 text-[var(--accent-primary)]" />
              Launch Demo Mode (Sample INR Data)
            </Button>
          </>
        ) : null}

        <p className="pt-2 text-center text-xs text-[var(--text-secondary)]">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-[var(--accent-primary)] hover:underline">
            Create one
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <Card className="p-8 text-center text-sm text-[var(--text-secondary)]">
          Loading sign-in...
        </Card>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
