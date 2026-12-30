"use client";

import { useState } from "react";
import { apiRequest, clearBrowserCookies } from "@/lib/api-client";
import { IconSignOut } from "@/components/ui/icons";

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await apiRequest<{ redirectTo: string }>("/api/auth/logout");
    } catch {
      // Fallback: clear client-accessible admin cookies and perform hard reload.
    }
    clearBrowserCookies(["zorshour-admin-auth", "zorshour-admin-auth.", "zorshour-admin-auth-"]);
    window.location.assign("/login");
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      className="btn-ghost btn-sm"
      title="Sign out"
    >
      <IconSignOut className="h-4 w-4" />
      <span className="hidden sm:inline">{pending ? "Signing out" : "Sign out"}</span>
    </button>
  );
}
