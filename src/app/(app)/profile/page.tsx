"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, Mail, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { useSpendWise } from "@/components/providers/spendwise-provider";
import { Badge } from "@/components/ui/badge";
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
import { formatDisplayDate } from "@/lib/format";
import { getInitials } from "@/lib/utils";
import { profileSchema, type ProfileInput } from "@/lib/validation/schemas";

export default function ProfilePage() {
  const { mode, profile, preferences, updateProfile } = useSpendWise();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: profile?.full_name ?? "",
      avatar_url: profile?.avatar_url ?? "",
    },
  });

  React.useEffect(() => {
    if (profile) {
      reset({
        full_name: profile.full_name,
        avatar_url: profile.avatar_url ?? "",
      });
    }
  }, [profile, reset]);

  const onSubmit = async (values: ProfileInput) => {
    try {
      await updateProfile(values);
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile.");
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Profile</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Manage your personal account identity in SpendWise.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-primary)]/15 text-lg font-semibold text-[var(--accent-primary)]">
            {getInitials(profile?.full_name ?? "SpendWise")}
          </div>
          <div className="min-w-0">
            <CardTitle className="truncate">{profile?.full_name ?? "User"}</CardTitle>
            <CardDescription className="truncate">
              {profile?.email ?? ""}
            </CardDescription>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant={mode === "supabase" ? "success" : "warning"}>
                <ShieldCheck className="h-3 w-3" />
                {mode === "supabase" ? "Supabase Verified Account" : "Demo Mode Profile"}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="prof-name">Full Name</Label>
              <Input id="prof-name" {...register("full_name")} />
              {errors.full_name ? (
                <p className="text-xs text-[var(--status-danger)]">
                  {errors.full_name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-email">Email Address (read-only)</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <Input
                  id="prof-email"
                  value={profile?.email ?? ""}
                  disabled
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-avatar">Avatar URL (optional)</Label>
              <Input
                id="prof-avatar"
                placeholder="https://..."
                {...register("avatar_url")}
              />
              {errors.avatar_url ? (
                <p className="text-xs text-[var(--status-danger)]">
                  {errors.avatar_url.message}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl bg-[var(--bg-secondary)]/70 p-3 text-xs text-[var(--text-secondary)]">
              <p className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                Account created:{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  {formatDisplayDate(
                    profile?.created_at?.slice(0, 10),
                    preferences.date_format,
                  )}
                </span>
              </p>
            </div>

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save Profile
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
