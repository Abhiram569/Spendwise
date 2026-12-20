import { format, isValid, parseISO } from "date-fns";
import { CURRENCIES } from "@/lib/constants";
import type { CurrencyCode, DateFormatOption } from "@/types/domain";

const DATE_FNS_MAP: Record<DateFormatOption, string> = {
  "DD MMM YYYY": "dd MMM yyyy",
  "YYYY-MM-DD": "yyyy-MM-dd",
  "DD/MM/YYYY": "dd/MM/yyyy",
  "MM/DD/YYYY": "MM/dd/yyyy",
};

export function getCurrencyMeta(code: CurrencyCode = "INR") {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0]!;
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = "INR",
  options?: { compact?: boolean; showSign?: boolean; maximumFractionDigits?: number },
): string {
  const meta = getCurrencyMeta(currency);
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const maxDigits =
    options?.maximumFractionDigits ??
    (currency === "JPY" ? 0 : Math.abs(safeAmount) % 1 === 0 ? 0 : 2);

  const formatter = new Intl.NumberFormat(meta.locale, {
    style: "currency",
    currency: meta.code,
    notation: options?.compact ? "compact" : "standard",
    maximumFractionDigits: options?.compact ? 1 : maxDigits,
    minimumFractionDigits: 0,
  });

  const formatted = formatter.format(Math.abs(safeAmount));
  if (safeAmount < 0) return `-${formatted}`;
  if (options?.showSign && safeAmount > 0) return `+${formatted}`;
  return formatted;
}

export function formatDisplayDate(
  isoDate: string | null | undefined,
  dateFormat: DateFormatOption = "DD MMM YYYY",
): string {
  if (!isoDate) return "—";
  const parsed = parseISO(isoDate);
  if (!isValid(parsed)) return isoDate;
  return format(parsed, DATE_FNS_MAP[dateFormat] ?? "dd MMM yyyy");
}

export function formatPercentage(value: number, showSign = false): string {
  if (!Number.isFinite(value)) return "0%";
  const rounded = Math.round(value * 10) / 10;
  const prefix = showSign && rounded > 0 ? "+" : "";
  return `${prefix}${rounded}%`;
}

export function toISODate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}
