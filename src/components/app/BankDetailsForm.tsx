"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError, apiRequest } from "@/lib/api-client";
import { IconCheck, IconShield } from "@/components/ui/icons";

export type MaskedBankDetails = {
  account_holder_name: string | null;
  account_number_last4: string | null;
  ifsc_code: string | null;
  upi_id: string | null;
  pan_number?: string | null;
};

function maskPan(pan: string | null | undefined): string {
  if (!pan || pan.length !== 10) return "—";
  return `${pan.slice(0, 2)}••••${pan.slice(6)}`;
}

export function BankDetailsForm({ initial }: { initial: MaskedBankDetails | null }) {
  const router = useRouter();
  const [saved, setSaved] = useState<MaskedBankDetails | null>(initial);
  const [form, setForm] = useState({
    accountHolderName: initial?.account_holder_name ?? "",
    accountNumber: "",
    ifscCode: initial?.ifsc_code ?? "",
    panNumber: initial?.pan_number ?? "",
    upiId: initial?.upi_id ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const update = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    setJustSaved(false);

    try {
      const result = await apiRequest<{ bankDetails: MaskedBankDetails | null }>(
        "/api/user/bank-details",
        {
          body: {
            accountHolderName: form.accountHolderName || null,
            accountNumber: form.accountNumber || null,
            ifscCode: form.ifscCode || null,
            panNumber: form.panNumber || null,
            upiId: form.upiId || null,
          },
        },
      );

      setSaved(result.bankDetails);
      setForm((current) => ({ ...current, accountNumber: "" }));
      setJustSaved(true);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiClientError ? caught.message : "Could not save that. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      {saved?.account_number_last4 || saved?.upi_id || saved?.pan_number ? (
        <div className="zs-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-200/80 bg-slate-50/80 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
            <IconShield className="h-4 w-4 text-emerald-600" />
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Verified Payout &amp; KYC on File
            </p>
          </div>
          <dl className="grid gap-3 px-5 py-4 sm:grid-cols-4">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Bank Account
              </dt>
              <dd className="mt-0.5 font-data text-sm font-semibold text-slate-900 dark:text-white">
                {saved.account_number_last4 ? `•••• ${saved.account_number_last4}` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                IFSC
              </dt>
              <dd className="mt-0.5 font-data text-sm font-medium text-slate-800 dark:text-slate-200">
                {saved.ifsc_code ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                PAN Card
              </dt>
              <dd className="mt-0.5 font-data text-sm font-medium text-slate-800 dark:text-slate-200">
                {maskPan(saved.pan_number)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                UPI ID
              </dt>
              <dd className="mt-0.5 truncate font-data text-sm font-medium text-slate-800 dark:text-slate-200">
                {saved.upi_id ?? "—"}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="zs-bezel">
        <div className="zs-bezel-core p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Bank Account &amp; PAN Details
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Update your payout bank account, IFSC, or PAN card number. Leave account number blank to
          keep the saved one.
        </p>

        {justSaved ? (
          <p
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
          >
            <IconCheck className="h-4 w-4" />
            Payout and PAN details updated.
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="accountHolderName" className="zs-label">
              Account Holder Name
            </label>
            <input
              id="accountHolderName"
              autoComplete="name"
              value={form.accountHolderName}
              onChange={(event) => update("accountHolderName")(event.target.value)}
              disabled={pending}
              maxLength={120}
              className="zs-input"
              placeholder="As printed on bank account"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="accountNumber" className="zs-label">
              Account Number
            </label>
            <input
              id="accountNumber"
              inputMode="numeric"
              autoComplete="off"
              value={form.accountNumber}
              onChange={(event) => update("accountNumber")(event.target.value.replace(/[^0-9]/g, ""))}
              disabled={pending}
              maxLength={34}
              className="zs-input font-data"
              placeholder={
                saved?.account_number_last4
                  ? `Stored: •••• ${saved.account_number_last4} (leave blank to keep)`
                  : "6 to 34 digits"
              }
            />
          </div>

          <div>
            <label htmlFor="ifscCode" className="zs-label">
              IFSC Code
            </label>
            <input
              id="ifscCode"
              value={form.ifscCode}
              onChange={(event) => update("ifscCode")(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              disabled={pending}
              maxLength={11}
              className="zs-input font-data uppercase"
              placeholder="HDFC0001234"
            />
          </div>

          <div>
            <label htmlFor="panNumber" className="zs-label">
              PAN Card Number
            </label>
            <input
              id="panNumber"
              value={form.panNumber}
              onChange={(event) => update("panNumber")(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              disabled={pending}
              maxLength={10}
              className="zs-input font-data uppercase"
              placeholder="ABCDE1234F"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="upiId" className="zs-label">
              UPI ID <span className="text-xs font-normal text-slate-400">(Optional)</span>
            </label>
            <input
              id="upiId"
              value={form.upiId}
              onChange={(event) => update("upiId")(event.target.value)}
              disabled={pending}
              maxLength={256}
              className="zs-input font-data text-sm"
              placeholder="name@bank"
            />
          </div>
        </div>

        <p className="mt-4 flex gap-2.5 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-950/70 dark:text-slate-300">
          <IconShield className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Your bank details are encrypted with AES-256 and used solely for payouts. PAN is
            required by law for statutory <strong>TDS (Tax Deducted at Source)</strong> deduction
            and compliance so neither you nor ZorShour face legal/tax issues.
          </span>
        </p>

        <button type="submit" disabled={pending} className="zs-btn-primary mt-5 w-full sm:w-auto sm:px-6">
          {pending ? "Saving..." : "Save Bank & PAN Details"}
        </button>
        </div>
      </form>
    </div>
  );
}
