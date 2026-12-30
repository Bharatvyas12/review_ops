"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { IconHome, IconShield, IconSettings } from "@/components/ui/icons";
import { UserSignOutButton } from "@/components/app/UserSignOutButton";
import { initials } from "@/lib/format";

const NAV = [
  { href: "/app", label: "Dashboard", icon: IconHome },
  { href: "/app/profile", label: "Profile & KYC", icon: IconSettings },
  { href: "/app/support", label: "Support", icon: IconShield },
] as const;

export function AppShell({
  name,
  email,
  zorshorId,
  children,
}: {
  name: string;
  email: string | null;
  zorshorId?: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/app" ? pathname === "/app" : pathname.startsWith(href);

  return (
    <div className="zs-canvas min-h-[100dvh] text-slate-900 dark:text-slate-100">
      {/* Floating Glass Island Navbar */}
      <div className="sticky top-0 z-30 px-3 pt-3 sm:px-6 sm:pt-4">
        <header className="mx-auto flex h-14 w-full max-w-5xl items-center gap-3 rounded-2xl border border-white/70 bg-white/85 px-3.5 shadow-[0_10px_35px_-10px_rgba(30,58,138,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/85 dark:shadow-[0_10px_35px_-10px_rgba(0,0,0,0.5)] sm:px-4">
          <Link href="/app" className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 font-data text-xs font-bold text-white shadow-sm"
            >
              ZS
            </span>
            <span className="font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
              ZorShour
            </span>
          </Link>

          <nav className="ml-3 hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all duration-200 ${
                  isActive(item.href)
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-600/30"
                    : "text-slate-600 hover:bg-blue-50/70 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {zorshorId ? (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-data text-[11px] font-bold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {zorshorId}
              </span>
            ) : null}

            <Link
              href="/app/profile"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 font-data text-[11px] font-bold text-blue-700 ring-1 ring-blue-200 transition hover:scale-105 dark:bg-slate-800 dark:text-blue-300 dark:ring-slate-700"
              title={email ?? name}
            >
              {initials(name)}
            </Link>

            <div className="hidden lg:block">
              <UserSignOutButton className="!px-3 !py-1.5 !text-xs" />
            </div>
          </div>
        </header>
      </div>

      <main className="zs-animate-in mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:pb-16">
        {children}
      </main>

      <footer className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 pb-24 text-xs text-slate-500 dark:text-slate-400 sm:px-6 lg:pb-10">
        <p className="truncate">
          {name}
          {zorshorId ? ` · ${zorshorId}` : ""}
          {email ? ` · ${email}` : ""}
        </p>
        <div className="lg:hidden">
          <UserSignOutButton className="!px-3 !py-1.5 !text-xs" />
        </div>
      </footer>

      {/* Mobile Floating Dock */}
      <nav
        className="fixed inset-x-3 bottom-3 z-30 rounded-2xl border border-white/70 bg-white/90 shadow-[0_12px_32px_-8px_rgba(30,58,138,0.2)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/90 lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-stretch p-1">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition-all duration-200 ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
