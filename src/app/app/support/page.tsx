import type { Metadata } from "next";
import { requireVerifiedUserOrRedirect } from "@/lib/auth";
import { publicEnv } from "@/lib/env/public";
import { CopyButton } from "@/components/ui/CopyButton";
import { IconExternal, IconShield } from "@/components/ui/icons";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Support" };

const FAQS = [
  {
    q: "How do I sign in to ZorShour?",
    a: "You can sign in using either your registered Email ID or your unique ZorShour Member ID (e.g. ZS-RAHUL-482). If you forget your password, use 'Forgot password?' on the sign-in screen to reset via Email OTP.",
  },
  {
    q: "Why does ZorShour collect my Bank Account and PAN Card?",
    a: "Your Bank Account & IFSC are used solely for sending your cashback payouts. Your PAN Card is legally required for statutory TDS deduction and government tax compliance so neither you nor ZorShour face any issues.",
  },
  {
    q: "When will product campaigns & review tracking go live?",
    a: "The ZorShour Review Operations Dashboard is upcoming. Since your registration and KYC are already confirmed, you'll be ready as soon as campaigns open.",
  },
] as const;

export default async function SupportPage() {
  const session = await requireVerifiedUserOrRedirect("/app/support");
  const supportEmail = publicEnv.supportEmail;

  return (
    <div className="space-y-6">
      <header>
        <p className="font-data text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
          ZorShour Help Desk
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Support
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Need help with your ZorShour ID, KYC details, or upcoming campaigns? Reach our support
          team directly by email.
        </p>
      </header>

      <section className="zs-bezel">
        <div className="zs-bezel-core p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Official Support Email
            </p>
            <p className="mt-1.5 font-data text-lg font-bold text-slate-900 dark:text-white">
              {supportEmail}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Support hours: Monday – Saturday, 10:00 AM – 7:00 PM IST · Typical reply within 24 hours.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <CopyButton
              value={supportEmail}
              label="Copy Email"
              className="zs-btn-secondary !px-3.5 !py-2 !text-xs"
            />
            <a
              href={`mailto:${supportEmail}?subject=${encodeURIComponent(
                `ZorShour Support${session.profile.zorshor_id ? ` (${session.profile.zorshor_id})` : ""}`,
              )}`}
              className="zs-btn-emerald !px-4 !py-2 !text-xs"
            >
              Email Support
              <IconExternal className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {session.profile.zorshor_id ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <IconShield className="h-4 w-4 text-emerald-600" />
              <span>
                Include your ZorShour ID{" "}
                <strong className="font-data text-slate-900 dark:text-white">
                  {session.profile.zorshor_id}
                </strong>{" "}
                in your email for faster assistance.
              </span>
            </div>
            <CopyButton
              value={session.profile.zorshor_id}
              label="Copy ID"
              className="zs-btn-secondary !px-2.5 !py-1 !text-xs"
            />
          </div>
        ) : null}
        </div>
      </section>

      <section className="zs-card divide-y divide-slate-100 dark:divide-slate-800">
        <div className="px-6 py-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
        </div>
        {FAQS.map((item) => (
          <div key={item.q} className="px-6 py-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{item.q}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {item.a}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
