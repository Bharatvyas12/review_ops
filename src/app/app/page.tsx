import type { Metadata } from "next";
import Link from "next/link";
import { requireVerifiedUserOrRedirect } from "@/lib/auth";
import { CopyButton } from "@/components/ui/CopyButton";
import {
  IconCheck,
  IconChevronRight,
  IconClipboard,
  IconInstagram,
  IconMegaphone,
  IconShield,
  IconStar,
  IconWallet,
  IconYoutube,
} from "@/components/ui/icons";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "ZorShour Dashboard" };

function maskPan(pan: string | null | undefined): string {
  if (!pan || pan.length !== 10) return "—";
  return `${pan.slice(0, 2)}••••${pan.slice(6)}`;
}

const UPCOMING_MODULES = [
  {
    title: "Verified Brand Campaigns",
    desc: "Claim curated products with transparent cashback & live slot counters.",
    tag: "Phase 2",
    icon: IconStar,
  },
  {
    title: "One-Tap Proof & Tracker",
    desc: "Upload order & review screenshots with real-time stage tracking.",
    tag: "Phase 2",
    icon: IconClipboard,
  },
  {
    title: "Direct TDS-Verified Payouts",
    desc: "Automated transfers straight to your encrypted bank account.",
    tag: "Ready",
    icon: IconWallet,
  },
] as const;

export default async function UserDashboardPage() {
  const session = await requireVerifiedUserOrRedirect("/app");

  const { data: bankData } = await session.supabase
    .from("bank_details")
    .select("account_holder_name, account_number_last4, ifsc_code, pan_number, upi_id")
    .eq("user_id", session.userId)
    .maybeSingle();

  const bank = bankData as {
    account_holder_name: string | null;
    account_number_last4: string | null;
    ifsc_code: string | null;
    pan_number: string | null;
    upi_id: string | null;
  } | null;

  const zorshorId = session.profile.zorshor_id ?? "Pending";

  return (
    <div className="space-y-6">
      {/* ── Flagship Asymmetric Upcoming Hero Banner (Cobalt + Midnight Glass) ─────────── */}
      <section className="zs-bezel">
        <div className="relative overflow-hidden rounded-[calc(1.75rem-0.375rem)] bg-gradient-to-br from-[#0B1530] via-[#102552] to-[#0D2B3E] p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] sm:p-8 lg:p-10">
          {/* Architectural background glow & dot matrix */}
          <div aria-hidden="true" className="zs-grid-pattern pointer-events-none absolute inset-0 opacity-50" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-blue-500/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl"
          />

          <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
            {/* Left Content (7 cols) */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <IconMegaphone className="h-3.5 w-3.5" />
                <span>Priority Onboarding Active</span>
              </div>

              <h1 className="mt-5 font-display text-3xl font-bold leading-[1.08] tracking-tight text-white sm:text-4xl">
                Your ZorShour Review Operations Dashboard is Upcoming
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                Welcome aboard, <strong className="text-white">{session.profile.full_name}</strong>.
                Your profile, Email OTP, and Bank/PAN TDS KYC are verified. Your account is queued
                for early access as soon as live brand campaigns open.
              </p>

              {/* Milestone Strip */}
              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { label: "Profile", done: true },
                  { label: "Email OTP", done: true },
                  { label: "Bank & PAN", done: true },
                  { label: "Campaigns", done: false },
                ].map((step) => (
                  <div
                    key={step.label}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                      step.done
                        ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
                        : "border-white/10 bg-white/[0.04] text-slate-400"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                        step.done ? "bg-emerald-500 text-slate-950" : "bg-white/10 text-slate-400"
                      }`}
                    >
                      {step.done ? (
                        <IconCheck className="h-2.5 w-2.5" />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                      )}
                    </span>
                    <span className="truncate">{step.label}</span>
                  </div>
                ))}
              </div>

              {/* Button-in-Button CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/app/profile"
                  className="group inline-flex items-center gap-3 rounded-full bg-emerald-500 py-2 pl-5 pr-2 text-sm font-bold text-slate-950 shadow-[0_10px_28px_-8px_rgba(16,185,129,0.6)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-emerald-400 active:scale-[0.98]"
                >
                  <span>Manage Profile &amp; KYC</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/15 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:scale-105">
                    <IconChevronRight className="h-4 w-4" />
                  </span>
                </Link>

                <Link
                  href="/app/support"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition hover:bg-white/10 active:scale-[0.98]"
                >
                  <span>Contact Support</span>
                </Link>
              </div>
            </div>

            {/* Right Asymmetric Bento Stack: What's Unlocking Next (5 cols) */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="font-data text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                    Unlocking Soon
                  </span>
                  <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 font-data text-[10px] font-semibold text-amber-300 ring-1 ring-amber-400/25">
                    Launching
                  </span>
                </div>

                <div className="space-y-2.5">
                  {UPCOMING_MODULES.map((mod) => (
                    <div
                      key={mod.title}
                      className="flex items-start gap-3 rounded-xl border border-white/8 bg-slate-950/70 p-3.5 transition hover:border-emerald-500/30"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20">
                        <mod.icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-white">{mod.title}</p>
                          <span className="font-data text-[10px] font-semibold text-slate-400">
                            {mod.tag}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                          {mod.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Bento Row 2: Machined ZorShour Creator Pass + KYC Details ───────── */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Physical-feel ZorShour Member Pass Card (6 cols) */}
        <section className="zs-bezel lg:col-span-6">
          <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[calc(1.75rem-0.375rem)] bg-gradient-to-br from-[#0E1B3D] via-[#13295C] to-[#0B1530] p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-blue-400/25 blur-2xl"
            />

            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 font-data text-xs font-bold text-slate-950">
                  ZS
                </span>
                <div>
                  <p className="font-data text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                    ZorShour Creator Pass
                  </p>
                  <p className="text-xs font-semibold text-emerald-400">Verified Member</p>
                </div>
              </div>

              <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 font-data text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Active
              </span>
            </div>

            <div className="relative my-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p className="font-data text-[10px] uppercase tracking-[0.18em] text-slate-400">
                Member ID (Use to Sign In)
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-3">
                <span className="font-data text-2xl font-bold tracking-[0.14em] text-white sm:text-[26px]">
                  {zorshorId}
                </span>
                {session.profile.zorshor_id ? (
                  <CopyButton
                    value={session.profile.zorshor_id}
                    label="Copy ID"
                    className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                  />
                ) : null}
              </div>
            </div>

            <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Holder</p>
                <p className="mt-0.5 font-semibold text-white">{session.profile.full_name}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Login Email</p>
                <p className="mt-0.5 font-data text-slate-200">{session.email ?? "—"}</p>
              </div>
            </div>
          </div>
        </section>

        {/* KYC & Social Snapshot (6 cols) */}
        <section className="zs-bezel lg:col-span-6">
          <div className="zs-bezel-core flex h-full flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-data text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
                    Vault &amp; Identity
                  </p>
                  <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                    Verified Account Summary
                  </h2>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20">
                  <IconShield className="h-4 w-4" />
                </span>
              </div>

              <dl className="mt-5 divide-y divide-slate-100 text-sm dark:divide-slate-800">
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400">Phone / WhatsApp</dt>
                  <dd className="font-data font-semibold text-slate-900 dark:text-white">
                    {session.profile.phone ?? "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400">Bank Account</dt>
                  <dd className="font-data font-semibold text-slate-900 dark:text-white">
                    {bank?.account_number_last4 ? `•••• ${bank.account_number_last4}` : "—"}
                    {bank?.ifsc_code ? ` · ${bank.ifsc_code}` : ""}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400">PAN (TDS KYC)</dt>
                  <dd className="font-data font-semibold text-slate-900 dark:text-white">
                    {maskPan(bank?.pan_number)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400">Social Handles</dt>
                  <dd className="flex flex-wrap items-center justify-end gap-2.5 text-xs font-semibold">
                    {session.profile.instagram_username ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2.5 py-0.5 text-pink-700 ring-1 ring-pink-200 dark:bg-pink-500/10 dark:text-pink-300 dark:ring-pink-500/20">
                        <IconInstagram className="h-3 w-3" />@{session.profile.instagram_username}
                      </span>
                    ) : null}
                    {session.profile.youtube_username ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-red-700 ring-1 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20">
                        <IconYoutube className="h-3 w-3" />@{session.profile.youtube_username}
                      </span>
                    ) : null}
                    {!session.profile.instagram_username && !session.profile.youtube_username ? (
                      <span className="text-slate-400">Not added</span>
                    ) : null}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Need to update details?</span>
              <Link
                href="/app/profile"
                className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
              >
                Edit Profile &amp; Bank
                <IconChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
