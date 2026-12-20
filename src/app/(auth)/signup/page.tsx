"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEMO_MODE_COOKIE } from "@/lib/constants";
import { getAppUrl, isDemoModeAllowed, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { signupSchema, type SignupInput } from "@/lib/validation/schemas";

export default function SignupPage() {
  const router = useRouter();
  const supabaseReady = isSupabaseConfigured();
  const demoAllowed = isDemoModeAllowed();
  const [formError, setFormError] = React.useState<string | null>(null);
  const [verificationSent, setVerificationSent] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const handleDemoMode = () => {
    document.cookie = `${DEMO_MODE_COOKIE}=1; Path=/; Max-Age=604800; SameSite=Lax`;
    toast.success("Entered Development / Demo Mode with sample INR data.");
    router.push("/dashboard");
    router.refresh();
  };

  const onSubmit = async (values: SignupInput) => {
    setFormError(null);
    if (!supabaseReady) {
      setFormError(
        "Supabase credentials are not configured in this environment. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, or launch Demo Mode below.",
      );
      return;
    }

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: `${getAppUrl()}/auth/callback?next=/dashboard`,
          data: {
            full_name: values.fullName,
          },
        },
      });
      if (error) {
        setFormError(error.message);
        return;
      }

      document.cookie = `${DEMO_MODE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;

      if (data.session) {
        toast.success("Account created! Welcome to SpendWise.");
        router.push("/dashboard");
        router.refresh();
        return;
      }

      setVerificationSent(values.email);
      toast.success("Verification email sent. Please check your inbox.");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to create account.",
      );
    }
  };

  if (verificationSent) {
    return (
      <Card className="p-2 text-center shadow-xl">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-success)]/15 text-[var(--status-success)]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Verify your email</CardTitle>
          <CardDescription>
            We sent a confirmation link to{" "}
            <span className="font-medium text-[var(--text-primary)]">
              {verificationSent}
            </span>
            . Open the link to activate your account and sign in.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/login">Back to Sign In</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="p-2 shadow-xl">
      <CardHeader>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>
          Start tracking income, budgets, and savings goals securely.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!supabaseReady ? (
          <div className="rounded-xl border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 p-3 text-xs text-[var(--status-warning)]">
            <p className="font-semibold">Supabase Not Configured</p>
            <p className="mt-1 text-[var(--text-secondary)]">
              Configure your Supabase project keys to enable real email/password
              sign-up, or try Demo Mode right now.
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

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="signup-name">Full name</Label>
            <Input
              id="signup-name"
              placeholder="Aarav Sharma"
              autoComplete="name"
              {...register("fullName")}
            />
            {errors.fullName ? (
              <p className="text-xs text-[var(--status-danger)]">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-email">Email address</Label>
            <Input
              id="signup-email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-xs text-[var(--status-danger)]">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-password">Password</Label>
            <Input
              id="signup-password"
              type="password"
              placeholder="Min 8 chars, upper, lower & number"
              autoComplete="new-password"
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-xs text-[var(--status-danger)]">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-confirm">Confirm password</Label>
            <Input
              id="signup-confirm"
              type="password"
              placeholder="Re-enter password"
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword ? (
              <p className="text-xs text-[var(--status-danger)]">
                {errors.confirmPassword.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create Account
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        {demoAllowed ? (
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={handleDemoMode}
          >
            <FlaskConical className="h-4 w-4 text-[var(--accent-primary)]" />
            Launch Demo Mode Instead
          </Button>
        ) : null}

        <p className="pt-2 text-center text-xs text-[var(--text-secondary)]">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-[var(--accent-primary)] hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
