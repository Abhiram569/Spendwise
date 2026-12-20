import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { differenceInCalendarDays, parseISO, startOfDay } from "date-fns";

/**
 * Optional scheduled endpoint to generate upcoming recurring payment reminders
 * without silently creating duplicate expense transactions.
 *
 * Security:
 * - Protected by CRON_SECRET bearer header (server-only env var).
 * - Requires SUPABASE_SERVICE_ROLE_KEY strictly on the server (never exposed to browser).
 * - Uses notifications.dedupe_key unique index for strict idempotency.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      {
        error:
          "Server Supabase configuration missing (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).",
      },
      { status: 503 },
    );
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: payments, error } = await admin
    .from("recurring_payments")
    .select("id, user_id, name, amount, next_payment_date, reminder_days_before")
    .eq("is_active", true)
    .eq("reminder_enabled", true);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const today = startOfDay(new Date());
  const notificationsToInsert = [];

  for (const p of payments ?? []) {
    const daysLeft = differenceInCalendarDays(parseISO(p.next_payment_date), today);
    if (daysLeft >= 0 && daysLeft <= p.reminder_days_before) {
      notificationsToInsert.push({
        user_id: p.user_id,
        title: `Upcoming payment: ${p.name}`,
        message: `Scheduled payment of ${p.amount} is due ${daysLeft === 0 ? "today" : `in ${daysLeft} day(s)`} (${p.next_payment_date}). Confirm once paid.`,
        kind: daysLeft <= 1 ? "warning" : "info",
        dedupe_key: `cron-recurring-${p.id}-${p.next_payment_date}`,
      });
    }
  }

  let created = 0;
  if (notificationsToInsert.length > 0) {
    const { data: inserted, error: insertError } = await admin
      .from("notifications")
      .upsert(notificationsToInsert, {
        onConflict: "user_id,dedupe_key",
        ignoreDuplicates: true,
      })
      .select("id");

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
    created = inserted?.length ?? 0;
  }

  return NextResponse.json({
    ok: true,
    checked: payments?.length ?? 0,
    remindersCreated: created,
  });
}
