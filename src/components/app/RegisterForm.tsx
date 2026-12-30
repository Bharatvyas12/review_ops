"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError, apiRequest } from "@/lib/api-client";
import { IconCheck, IconInstagram, IconYoutube } from "@/components/ui/icons";

type RegisterResult = {
  redirectTo: string;
  otp: { issued: boolean; delivered: boolean; emailConfigured: boolean; maskedEmail: string } | null;
};

export function RegisterForm({ disabled = false }: { disabled?: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    instagramUsername: "",
    youtubeUsername: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const update = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const passwordLongEnough = form.password.length >= 8;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const result = await apiRequest<RegisterResult>("/api/user/auth/register", {
        body: {
          fullName: form.fullName,
          phone: form.phone,
          email: form.email,
          password: form.password,
          instagramUsername: form.instagramUsername || null,
          youtubeUsername: form.youtubeUsername || null,
        },
      });

      setForm((current) => ({ ...current, password: "" }));
      const search = result.otp && !result.otp.emailConfigured ? "?delivery=console" : "";
      router.replace(`${result.redirectTo}${search}`);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiClientError ? caught.message : "Something went wrong. Please try again.",
      );
      setPending(false);
    }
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="zs-label">
            Full Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="fullName"
            name="fullName"
            autoComplete="name"
            required
            disabled={disabled || pending}
            value={form.fullName}
            onChange={(event) => update("fullName")(event.target.value)}
            className="zs-input"
            placeholder="Rahul Sharma"
          />
        </div>

        <div>
          <label htmlFor="phone" className="zs-label">
            Phone / WhatsApp <span className="text-rose-500">*</span>
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            disabled={disabled || pending}
            value={form.phone}
            onChange={(event) => update("phone")(event.target.value)}
            className="zs-input"
            placeholder="98765 43210"
          />
        </div>
      </div>

      <div>
        <label htmlFor="email" className="zs-label">
          Email ID <span className="text-rose-500">*</span>
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          required
          disabled={disabled || pending}
          value={form.email}
          onChange={(event) => update("email")(event.target.value)}
          className="zs-input"
          placeholder="you@example.com"
        />
        <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
          We&apos;ll send a 6-digit verification code to this email.
        </p>
      </div>

      <div>
        <label htmlFor="password" className="zs-label">
          Password <span className="text-rose-500">*</span>
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            disabled={disabled || pending}
            value={form.password}
            onChange={(event) => update("password")(event.target.value)}
            className="zs-input pr-16"
            placeholder="At least 8 characters"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <p
          className={`mt-1 flex items-center gap-1.5 text-[12px] ${
            passwordLongEnough ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400"
          }`}
        >
          {passwordLongEnough ? <IconCheck className="h-3.5 w-3.5" /> : null}
          {form.password.length === 0
            ? "Minimum 8 characters."
            : passwordLongEnough
              ? "Strong enough."
              : `${8 - form.password.length} more character${8 - form.password.length === 1 ? "" : "s"} needed.`}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Social Handles (Optional)
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="instagramUsername" className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <IconInstagram className="h-3.5 w-3.5 text-pink-600" />
              Instagram ID
            </label>
            <input
              id="instagramUsername"
              name="instagramUsername"
              autoCapitalize="none"
              disabled={disabled || pending}
              value={form.instagramUsername}
              onChange={(event) => update("instagramUsername")(event.target.value)}
              className="zs-input !py-2 !text-sm"
              placeholder="@yourhandle"
            />
          </div>

          <div>
            <label htmlFor="youtubeUsername" className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <IconYoutube className="h-3.5 w-3.5 text-red-600" />
              YouTube ID
            </label>
            <input
              id="youtubeUsername"
              name="youtubeUsername"
              autoCapitalize="none"
              disabled={disabled || pending}
              value={form.youtubeUsername}
              onChange={(event) => update("youtubeUsername")(event.target.value)}
              className="zs-input !py-2 !text-sm"
              placeholder="@yourchannel"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={
          disabled || pending || form.fullName.trim().length < 2 || !form.email || !form.phone || !passwordLongEnough
        }
        className="zs-btn-primary group w-full justify-between !py-2.5 !pl-5 !pr-2.5"
      >
        <span>{pending ? "Sending verification code..." : "Continue to Email Verification"}</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:scale-105 dark:bg-slate-950/15">
          {pending ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <span aria-hidden="true">→</span>
          )}
        </span>
      </button>
    </form>
  );
}
