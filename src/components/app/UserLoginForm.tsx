"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiClientError, apiRequest } from "@/lib/api-client";

export function UserLoginForm({
  disabled = false,
  nextPath,
  passwordResetSuccess = false,
}: {
  disabled?: boolean;
  nextPath?: string;
  passwordResetSuccess?: boolean;
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const result = await apiRequest<{ redirectTo: string }>("/api/user/auth/login", {
        body: { identifier, password },
      });
      setPassword("");
      const target =
        nextPath && result.redirectTo === "/app" && nextPath.startsWith("/app/")
          ? nextPath
          : result.redirectTo;
      router.replace(target);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiClientError ? caught.message : "Something went wrong. Please try again.",
      );
      setPassword("");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {passwordResetSuccess ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-[13px] font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
        >
          Password updated successfully. Sign in with your new password.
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
        <label htmlFor="identifier" className="zs-label">
          Email ID or ZorShour ID
        </label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          required
          disabled={disabled || pending}
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          className="zs-input"
          placeholder="you@example.com or ZS-RAHUL-482"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="text-[13px] font-semibold text-slate-700 dark:text-slate-300">
            Password
          </label>
          <Link
            href="/app/forgot-password"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            disabled={disabled || pending}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="zs-input pr-16"
            placeholder="••••••••"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={disabled || pending || identifier.trim().length === 0 || password.length === 0}
        className="zs-btn-primary group w-full justify-between !py-2.5 !pl-5 !pr-2.5"
      >
        <span>{pending ? "Signing in..." : "Sign in to ZorShour"}</span>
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
