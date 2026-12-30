"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError, apiRequest } from "@/lib/api-client";
import { IconAlert } from "@/components/ui/icons";

const RESEND_COOLDOWN_SECONDS = 30;

type SendResult = {
  delivered: boolean;
  emailConfigured: boolean;
  maskedEmail: string;
  devNotice: string | null;
};

export function OtpForm({
  maskedEmail,
  devConsoleHint = false,
}: {
  maskedEmail: string;
  devConsoleHint?: boolean;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [showDevHint, setShowDevHint] = useState(devConsoleHint);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      const result = await apiRequest<{ redirectTo: string }>("/api/user/auth/otp/verify", {
        body: { code },
      });
      router.replace(result.redirectTo || "/app/onboarding/bank");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiClientError ? caught.message : "Something went wrong. Please try again.",
      );
      setCode("");
      setPending(false);
    }
  }

  async function resend() {
    setError(null);
    setNotice(null);
    setSending(true);

    try {
      const result = await apiRequest<SendResult>("/api/user/auth/otp/send", { body: {} });
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setShowDevHint(!result.emailConfigured);
      setNotice(
        result.delivered
          ? `A new 6-digit code was sent to ${result.maskedEmail}.`
          : `A new code was generated for ${result.maskedEmail}.`,
      );
    } catch (caught) {
      setError(caught instanceof ApiClientError ? caught.message : "Could not send a new code.");
    } finally {
      setSending(false);
    }
  }

  const ready = code.length === 6;

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {showDevHint ? (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[13px] leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <span className="font-semibold">Dev mode (RESEND_API_KEY not set):</span> Check your
            terminal running <code className="font-mono">npm run dev</code> for{" "}
            <code className="font-mono">[email-otp]</code>.
          </p>
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
        >
          {error}
        </p>
      ) : null}

      {notice ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-[13px] font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
        >
          {notice}
        </p>
      ) : null}

      <div>
        <label htmlFor="code" className="zs-label">
          6-digit OTP sent to <span className="font-semibold text-slate-900 dark:text-white">{maskedEmail}</span>
        </label>
        <input
          id="code"
          ref={inputRef}
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          disabled={pending}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
          className="zs-input font-data text-center text-[26px] font-bold tracking-[0.42em]"
          placeholder="••••••"
          aria-describedby="code-help"
        />
        <p id="code-help" className="mt-1.5 text-[12px] text-slate-500 dark:text-slate-400">
          Check your inbox (and spam folder). Code expires in 5 minutes.
        </p>
      </div>

      <button
        type="submit"
        disabled={pending || !ready}
        className="zs-btn-emerald group w-full justify-between !py-2.5 !pl-5 !pr-2.5"
      >
        <span>{pending ? "Verifying OTP..." : "Verify Email & Continue"}</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:scale-105">
          {pending ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <span aria-hidden="true">→</span>
          )}
        </span>
      </button>

      <div className="flex items-center justify-between gap-3 pt-1">
        <p className="text-[13px] text-slate-500 dark:text-slate-400">Didn&apos;t receive it?</p>
        <button
          type="button"
          onClick={resend}
          disabled={sending || cooldown > 0}
          className="zs-btn-ghost font-data !text-[13px]"
        >
          {sending ? "Sending..." : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
        </button>
      </div>
    </form>
  );
}
