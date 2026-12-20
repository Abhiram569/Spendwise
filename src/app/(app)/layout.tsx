import { AppShell } from "@/components/layout/app-shell";
import { SpendWiseProvider } from "@/components/providers/spendwise-provider";

export default function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SpendWiseProvider>
      <AppShell>{children}</AppShell>
    </SpendWiseProvider>
  );
}
