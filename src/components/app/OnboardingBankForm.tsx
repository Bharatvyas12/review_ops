"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError, apiRequest } from "@/lib/api-client";
import { CopyButton } from "@/components/ui/CopyButton";
import { IconCheck, IconShield } from "@/components/ui/icons";

type SaveResult = {
  zorshorId: string | null;
  onboardingCompleted: boolean;
};

export function OnboardingBankForm({
  userName,
  initialHolderName,
}: {
  userName: string;
  initialHolderName?: string | null;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    accountHolderName: initialHolderName ?? userName,
    accountNumber: "",
    ifscCode: "",
    panNumber: "",
    upiId: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmedId, setConfirmedId] = useState<string | null>(null);

  const update = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const result = await apiRequest<SaveResult>("/api/user/bank-details", {
        body: {
          accountHolderName: form.accountHolderName,
          accountNumber: form.accountNumber,
          ifscCode: form.ifscCode,
          panNumber: form.panNumber,
          upiId: form.upiId || null,
          completeOnboarding: true,
        },
      });

      setForm((current) => ({ ...current, accountNumber: "" }));

      if (result.zorshorId) {
        setConfirmedId(result.zorshorId);
        router.refresh();
      } else {
        router.replace("/app");
        router.refresh();
      }
    } catch (caught) {
      setError(
        caught instanceof ApiClientError ? caught.message : "Could not save payout details. Please try again.",
      );
      setPending(false);
    }
  }

  if (confirmedId) {
    return (
      <div className="zs-animate-in space-y-5">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-300">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
              <IconCheck className="h-4 w-4" />
            </span>
            <p className="font-display text-base font-bold">Registration Confirmed!</p>
          </div>
          <p className="mt-1.5 text-sm text-emerald-800/90 dark:text-emerald-200/80">
            Your ZorShour account, Email OTP, and Payout/TDS KYC details are verified and locked in.
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-[#0E1628] to-slate-950 p-5 text-white shadow-[0_18px_36px_-14px_rgba(15,23,42,0.55),inset_0_1px_0_rgba(255,255,255,0.14)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-500/20 blur-2xl"
          />
          <div className="relative flex items-center justify-between">
            <p className="font-data text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">
              Your ZorShour Member Pass
            </p>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-data text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/25">
              Active
            </span>
          </div>
          <div className="relative mt-3 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <p className="font-data text-2xl font-bold tracking-[0.14em] text-white sm:text-[26px]">
              {confirmedId}
            </p>
            <CopyButton
              value={confirmedId}
              label="Copy ID"
              className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
            />
          </div>
          <p className="relative mt-3 text-xs leading-relaxed text-slate-300">
            Save this ID! You can sign in anytime using{" "}
            <strong className="text-white">{confirmedId}</strong> or your registered{" "}
            <strong className="text-white">Email ID</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            router.replace("/app");
            router.refresh();
          }}
          className="zs-btn-emerald group w-full justify-between !py-2.5 !pl-5 !pr-2.5"
        >
          <span>Open ZorShour Dashboard</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:scale-105">
            <span aria-hidden="true">→</span>
          </span>
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
        >
          {error}
        </p>
      ) : null}

      <div>
        <label htmlFor="accountHolderName" className="zs-label">
          Bank Account Holder Name <span className="text-rose-500">*</span>
        </label>
        <input
          id="accountHolderName"
          autoComplete="name"
          required
          disabled={pending}
          value={form.accountHolderName}
          onChange={(event) => update("accountHolderName")(event.target.value)}
          className="zs-input"
          placeholder="Name as on bank passbook"
        />
      </div>

      <div>
        <label htmlFor="accountNumber" className="zs-label">
          Bank Account Number <span className="text-rose-500">*</span>
        </label>
        <input
          id="accountNumber"
          inputMode="numeric"
          autoComplete="off"
          required
          disabled={pending}
          maxLength={34}
          value={form.accountNumber}
          onChange={(event) => update("accountNumber")(event.target.value.replace(/[^0-9]/g, ""))}
          className="zs-input font-data"
          placeholder="6 to 34 digits"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ifscCode" className="zs-label">
            IFSC Code <span className="text-rose-500">*</span>
          </label>
          <input
            id="ifscCode"
            required
            disabled={pending}
            maxLength={11}
            value={form.ifscCode}
            onChange={(event) => update("ifscCode")(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            className="zs-input font-data uppercase"
            placeholder="HDFC0001234"
          />
        </div>

        <div>
          <label htmlFor="panNumber" className="zs-label">
            PAN Card Number <span className="text-rose-500">*</span>
          </label>
          <input
            id="panNumber"
            required
            disabled={pending}
            maxLength={10}
            value={form.panNumber}
            onChange={(event) => update("panNumber")(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            className="zs-input font-data uppercase"
            placeholder="ABCDE1234F"
          />
        </div>
      </div>

      <div>
        <label htmlFor="upiId" className="zs-label">
          UPI ID <span className="text-xs font-normal text-slate-400">(Optional)</span>
        </label>
        <input
          id="upiId"
          disabled={pending}
          maxLength={256}
          value={form.upiId}
          onChange={(event) => update("upiId")(event.target.value)}
          className="zs-input font-data text-sm"
          placeholder="yourname@upi"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
        <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
          <IconShield className="h-4 w-4 text-emerald-600" />
          <span>Why we collect Bank &amp; PAN details</span>
        </div>
        <p className="mt-1.5">
          Your <strong>Bank Account &amp; IFSC</strong> are used exclusively to transfer your
          cashback/review payouts directly to you. Your <strong>PAN Card</strong> is required under
          Indian tax regulations for statutory <strong>TDS (Tax Deducted at Source)</strong>{" "}
          deduction, government filing, and compliance so there are no legal or tax issues for you
          or ZorShour. All account numbers are protected with AES-256 encryption.
        </p>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="zs-btn-emerald group w-full justify-between !py-2.5 !pl-5 !pr-2.5"
      >
        <span>{pending ? "Saving & Generating ZorShour ID..." : "Complete Registration & Get ZorShour ID"}</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:scale-105">
          {pending ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <span aria-hidden="true">→</span>
          )}
        </span>
      </button>
    </form>
  );
}
