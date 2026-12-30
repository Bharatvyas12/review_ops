"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError, apiRequest } from "@/lib/api-client";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "reset">("request");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function sendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      const result = await apiRequest<{ message: string }>("/api/user/auth/forgot-password/send", {
        body: { identifier },
      });
      setNotice(result.message);
      setStep("reset");
    } catch (caught) {
      setError(
        caught instanceof ApiClientError ? caught.message : "Could not send reset code. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const result = await apiRequest<{ redirectTo: string }>("/api/user/auth/forgot-password/reset", {
        body: { identifier, code, newPassword },
      });
      router.replace(result.redirectTo || "/app/login?reset=1");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiClientError ? caught.message : "Could not reset password. Please try again.",
      );
      setPending(false);
    }
  }

  if (step === "request") {
    return (
      <form onSubmit={sendOtp} className="space-y-4" noValidate>
        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          >
            {error}
          </p>
        ) : null}

        <div>
          <label htmlFor="identifier" className="zs-label">
            Email ID or ZorShour ID
          </label>
          <input
            id="identifier"
            type="text"
            autoCapitalize="none"
            required
            disabled={pending}
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            className="zs-input"
            placeholder="you@example.com or ZS-RAHUL-482"
          />
          <p className="mt-1.5 text-[12px] text-slate-500 dark:text-slate-400">
            We&apos;ll email a 6-digit OTP to your registered email address.
          </p>
        </div>

        <button
          type="submit"
          disabled={pending || identifier.trim().length < 2}
          className="zs-btn-primary w-full"
        >
          {pending ? "Sending OTP..." : "Send Reset OTP →"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={resetPassword} className="space-y-4" noValidate>
      {notice ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-[13px] font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
        >
          {notice}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
        >
          {error}
        </p>
      ) : null}

      <div>
        <label htmlFor="otp-code" className="zs-label">
          6-Digit Email OTP
        </label>
        <input
          id="otp-code"
          type="text"
          inputMode="numeric"
          maxLength={6}
          required
          disabled={pending}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
          className="zs-input font-data text-center text-xl font-bold tracking-[0.35em]"
          placeholder="••••••"
        />
      </div>

      <div>
        <label htmlFor="newPassword" className="zs-label">
          New Password
        </label>
        <div className="relative">
          <input
            id="newPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            minLength={8}
            required
            disabled={pending}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="zs-input pr-16"
            placeholder="At least 8 characters"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={pending || code.length !== 6 || newPassword.length < 8}
        className="zs-btn-emerald w-full"
      >
        {pending ? "Updating password..." : "Reset Password →"}
      </button>

      <button
        type="button"
        onClick={() => {
          setStep("request");
          setCode("");
          setError(null);
        }}
        className="zs-btn-ghost w-full text-xs"
      >
        Change Email / ZorShour ID or Resend OTP
      </button>
    </form>
  );
}
