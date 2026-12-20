export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return false;
  if (
    url.includes("your-project-ref") ||
    key.includes("your-supabase-anon-key")
  ) {
    return false;
  }
  return url.startsWith("https://") || url.startsWith("http://");
}

export function isDemoModeAllowed(): boolean {
  if (!isSupabaseConfigured()) return true;
  return process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE === "true";
}

export function getAppUrl(): string {
  const url = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (url) return url.replace(/\/+$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "http://localhost:3000";
}
