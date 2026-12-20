import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { SpendWiseLogo } from "@/components/brand/logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-primary)]">
      <header className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)]/70 px-4 sm:px-8">
        <Link href="/">
          <SpendWiseLogo />
        </Link>
        <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <ShieldCheck className="h-4 w-4 text-[var(--status-success)]" />
          <span className="hidden sm:inline">Secured with RLS &amp; Session Auth</span>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
