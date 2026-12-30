import type { ReactNode } from "react";
import Link from "next/link";
import { IconCheck, IconShield } from "@/components/ui/icons";

export type AuthFrameMode = "register" | "onboarding" | "login" | "forgot";

const ONBOARDING_STEPS = [
  { num: 1, title: "Create Account", desc: "Name, WhatsApp number & optional socials" },
  { num: 2, title: "Verify Email OTP", desc: "6-digit security code sent to your email" },
  { num: 3, title: "Bank & PAN (TDS)", desc: "Encrypted payout setup & ZorShour ID" },
] as const;

const LOGIN_HIGHLIGHTS = [
  { num: "01", title: "Flexible Sign In", desc: "Log in with your Email ID or ZorShour ID (ZS-...)" },
  { num: "02", title: "Profile & KYC Vault", desc: "View and update your bank, PAN, and social handles" },
  { num: "03", title: "Dashboard Updates", desc: "Early access status & direct support desk" },
] as const;

const FORGOT_STEPS = [
  { num: "01", title: "Identify Account", desc: "Enter your registered Email ID or ZorShour ID" },
  { num: "02", title: "Email OTP Check", desc: "Confirm ownership with a 6-digit verification code" },
  { num: "03", title: "Set New Password", desc: "Create a fresh password and sign right back in" },
] as const;

export function AuthFrame({
  title,
  subtitle,
  step,
  mode = "register",
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  step?: 1 | 2 | 3 | 4;
  mode?: AuthFrameMode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const isLogin = mode === "login";
  const isForgot = mode === "forgot";

  const badgeText = isLogin
    ? "Member Portal"
    : isForgot
      ? "Account Recovery"
      : "Priority Creator Onboarding";

  const leftHeadline = isLogin
    ? "Good to see you back on ZorShour."
    : isForgot
      ? "Recover your ZorShour access in seconds."
      : "Register once. Ready for every campaign & payout.";

  const leftBody = isLogin
    ? "Sign in anytime with either your Email ID or your unique ZorShour Member ID to check your status, update KYC, or reach support."
    : isForgot
      ? "No stress if you forgot your password. Request a 6-digit OTP to your registered email and reset it securely."
      : "Complete quick onboarding in 3 simple steps. Once Bank & PAN KYC is saved, your unique ZorShour Member ID is generated automatically.";

  const topAction = isLogin
    ? { href: "/app/register", label: "Create Account" }
    : { href: "/app/login", label: "Sign in" };

  return (
    <main className="zs-canvas relative min-h-[100dvh] overflow-x-hidden text-slate-900 dark:text-slate-100">
      <div aria-hidden="true" className="zs-grid-pattern pointer-events-none fixed inset-0 opacity-45" />

      {/* Clean Single-Action Top Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
        <Link href="/app/login" className="flex items-center gap-2.5 sm:gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 font-data text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(37,99,235,0.55),inset_0_1px_0_rgba(255,255,255,0.3)] sm:h-10 sm:w-10 sm:rounded-2xl sm:text-sm">
            ZS
          </span>
          <div>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              ZorShour
            </span>
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400 sm:text-[10px]">
              Creator Network
            </p>
          </div>
        </Link>

        <Link href={topAction.href} className="zs-btn-secondary !px-4 !py-2 !text-xs sm:!text-[13px]">
          {topAction.label}
        </Link>
      </header>

      {/* Main Two-Column Grid — top-aligned so there is zero awkward blank gap */}
      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-start gap-8 px-4 py-6 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-8">
        {/* Left Contextual Column (5 cols) */}
        <section className="hidden lg:col-span-5 lg:block lg:pt-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/90 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-blue-600 dark:bg-blue-400" />
            {badgeText}
          </span>

          <h2 className="mt-4 font-display text-[34px] font-bold leading-[1.12] tracking-tight text-slate-900 dark:text-white">
            {leftHeadline}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
            {leftBody}
          </p>

          {isLogin || isForgot ? (
            <ol className="mt-7 space-y-3">
              {(isLogin ? LOGIN_HIGHLIGHTS : FORGOT_STEPS).map((item) => (
                <li
                  key={item.num}
                  className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white/80 p-3.5 shadow-xs backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/70"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-data text-xs font-bold text-blue-700 ring-1 ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/25">
                    {item.num}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <ol className="mt-7 space-y-3">
              {ONBOARDING_STEPS.map((item) => {
                const completed = step ? step > item.num : false;
                const active = step === item.num;
                return (
                  <li
                    key={item.num}
                    className={`flex items-center gap-3.5 rounded-2xl border p-3.5 transition-all duration-300 ${
                      active
                        ? "border-blue-200 bg-white shadow-[0_12px_28px_-12px_rgba(37,99,235,0.22)] dark:border-blue-500/40 dark:bg-slate-900"
                        : completed
                          ? "border-emerald-200/80 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10"
                          : "border-slate-200/70 bg-white/60 backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/50"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-data text-xs font-bold ${
                        completed
                          ? "bg-emerald-600 text-white"
                          : active
                            ? "bg-blue-600 text-white shadow-sm shadow-blue-600/30"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {completed ? <IconCheck className="h-4 w-4" /> : `0${item.num}`}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <IconShield className="h-4 w-4 text-emerald-600" />
              TDS Compliant Payouts
            </span>
            <span>·</span>
            <span>zorshour.com</span>
          </div>
        </section>

        {/* Right Form Card Column (7 cols) */}
        <section className="zs-animate-in lg:col-span-7">
          <div className="mx-auto w-full max-w-lg">
            {/* Compact Mobile Stepper */}
            {step && step <= 3 ? (
              <div className="mb-4 flex items-center gap-1.5 lg:hidden">
                {ONBOARDING_STEPS.map((item) => {
                  const completed = step > item.num;
                  const active = step === item.num;
                  return (
                    <div
                      key={item.num}
                      className={`flex flex-1 items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-bold ${
                        completed
                          ? "bg-emerald-600 text-white"
                          : active
                            ? "bg-blue-600 text-white"
                            : "bg-white/85 text-slate-400 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
                      }`}
                    >
                      <span>0{item.num}</span>
                      <span>{item.title.split(" ")[0]}</span>
                    </div>
                  );
                })}
              </div>
            ) : null}

            <div className="zs-bezel">
              <div className="zs-bezel-core p-5 sm:p-7">
                {step && step <= 3 ? (
                  <div className="mb-4 flex items-center gap-3">
                    <span className="rounded-full bg-blue-50 px-3 py-1 font-data text-[11px] font-bold text-blue-700 ring-1 ring-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/25">
                      Step 0{step} of 03
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500"
                        style={{ width: `${(step / 3) * 100}%` }}
                      />
                    </div>
                  </div>
                ) : null}

                <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                  {title}
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {subtitle}
                </p>

                <div className="mt-5">{children}</div>
              </div>
            </div>

            {footer ? (
              <div className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
                {footer}
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
