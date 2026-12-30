"use client";

import { useState } from "react";
import { apiRequest, clearBrowserCookies } from "@/lib/api-client";
import { IconSignOut } from "@/components/ui/icons";

/** Signs out the user session without affecting any open admin session. */
export function UserSignOutButton({ className = "" }: { className?: string }) {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await apiRequest<{ redirectTo: string }>("/api/user/auth/logout");
    } catch {
      // Fallback: clear client-accessible cookies below and perform hard reload.
    }
    clearBrowserCookies(["sb-"]);
    window.location.assign("/app/login");
  }

  return (
    <button type="button" onClick={signOut} disabled={pending} className={`zs-btn-ghost ${className}`}>
      <IconSignOut className="h-4 w-4" />
      {pending ? "Signing out" : "Sign out"}
    </button>
  );
}
