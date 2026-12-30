import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/app/AuthFrame";
import { RegisterForm } from "@/components/app/RegisterForm";
import { getSessionUser } from "@/lib/auth";
import { SETUP_HINT, isSupabaseConfigured } from "@/lib/env/public";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Create ZorShour Account" };

export default async function RegisterPage() {
  const session = await getSessionUser();
  if (session?.profile) {
    if (!session.profile.email_verified) redirect("/app/verify");
    if (!session.profile.onboarding_completed) redirect("/app/onboarding/bank");
    redirect("/app");
  }

  return (
    <AuthFrame
      step={1}
      title="Create your ZorShour account"
      subtitle="Register with your details, verify your email OTP, and add your payout bank & PAN."
      footer={
        <>
          Already have a ZorShour ID or account?{" "}
          <Link
            href="/app/login"
            className="font-semibold text-blue-600 underline-offset-4 hover:underline dark:text-blue-400"
          >
            Sign in
          </Link>
        </>
      }
    >
      {!isSupabaseConfigured ? (
        <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[13px] leading-relaxed text-amber-900">
          <span className="font-semibold">Supabase is not configured.</span> {SETUP_HINT}
        </p>
      ) : null}

      <RegisterForm disabled={!isSupabaseConfigured} />
    </AuthFrame>
  );
}
