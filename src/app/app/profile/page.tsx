import type { Metadata } from "next";
import { requireVerifiedUserOrRedirect } from "@/lib/auth";
import { ProfileEditForm } from "@/components/app/ProfileEditForm";
import { BankDetailsForm, type MaskedBankDetails } from "@/components/app/BankDetailsForm";
import { CopyButton } from "@/components/ui/CopyButton";
import { IconCheck } from "@/components/ui/icons";
import { initials } from "@/lib/format";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const session = await requireVerifiedUserOrRedirect("/app/profile");

  const { data } = await session.supabase
    .from("bank_details")
    .select("account_holder_name, account_number_last4, ifsc_code, upi_id, pan_number")
    .eq("user_id", session.userId)
    .maybeSingle();

  const bankDetails = (data as MaskedBankDetails | null) ?? null;

  return (
    <div className="space-y-6">
      <header>
        <p className="font-data text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
          ZorShour Member Profile
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile &amp; Payout KYC
        </h1>
      </header>

      <section className="zs-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-900 font-data text-sm font-bold text-emerald-400 dark:bg-emerald-500 dark:text-slate-950">
            {initials(session.profile.full_name)}
          </span>
          <div>
            <p className="font-display text-base font-bold text-slate-900 dark:text-white">
              {session.profile.full_name}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{session.email}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20">
                <IconCheck className="h-3 w-3" />
                Email Verified
              </span>
            </div>
          </div>
        </div>

        {session.profile.zorshor_id ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-950">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                ZorShour ID
              </p>
              <p className="font-data text-sm font-bold text-slate-900 dark:text-white">
                {session.profile.zorshor_id}
              </p>
            </div>
            <CopyButton
              value={session.profile.zorshor_id}
              label="Copy"
              className="zs-btn-secondary !px-2.5 !py-1 !text-xs"
            />
          </div>
        ) : null}
      </section>

      <ProfileEditForm
        initialFullName={session.profile.full_name}
        initialPhone={session.profile.phone}
        initialInstagram={session.profile.instagram_username ?? null}
        initialYoutube={session.profile.youtube_username ?? null}
      />

      <BankDetailsForm initial={bankDetails} />
    </div>
  );
}
