import type { ReactNode } from "react";
import { AppShell } from "@/components/app/AppShell";
import { getSessionUser } from "@/lib/auth";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getSessionUser();

  if (
    !session?.profile ||
    !session.profile.email_verified ||
    !session.profile.onboarding_completed
  ) {
    return <>{children}</>;
  }

  return (
    <AppShell
      name={session.profile.full_name}
      email={session.email}
      zorshorId={session.profile.zorshor_id}
    >
      {children}
    </AppShell>
  );
}
