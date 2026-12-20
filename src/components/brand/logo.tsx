import { cn } from "@/lib/utils";

interface SpendWiseLogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

export function SpendWiseLogo({
  className,
  showWordmark = true,
  size = "md",
}: SpendWiseLogoProps) {
  const boxSize =
    size === "sm" ? "h-7 w-7 rounded-lg" : size === "lg" ? "h-10 w-10 rounded-xl" : "h-8 w-8 rounded-xl";
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "relative flex shrink-0 items-center justify-center bg-gradient-to-br from-[#8B7CFF] to-[#6C63FF] shadow-sm",
          boxSize,
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-[60%] w-[60%] text-white"
          aria-hidden="true"
        >
          <path
            d="M4 16L9.5 10.5L13.5 14.5L20 7.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 7.5H20V12"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showWordmark ? (
        <span className={cn("font-semibold tracking-tight text-[var(--text-primary)]", textSize)}>
          Spend<span className="text-[var(--accent-primary)]">Wise</span>
        </span>
      ) : null}
    </span>
  );
}
