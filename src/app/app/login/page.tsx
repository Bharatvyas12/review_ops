import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/app/AuthFrame";
import { UserLoginForm } from "@/components/app/UserLoginForm";
import { getSessionUser } from "@/lib/auth";
import { SETUP_HINT, isSupabaseConfigured } from "@/lib/env/public";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Sign in" };

export default async function UserLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; setup?: string; reset?: string }>;
}) {
  const params = await searchParams;
  const session = await getSessionUser();

  if (session?.profile) {
    if (!session.profile.email_verified) redirect("/app/verify");
    if (!session.profile.onboarding_completed) redirect("/app/onboarding/bank");
    redirect("/app");
  }

  const nextPath =
    params.next && params.next.startsWith("/app/") ? params.next : undefined;

  return (
    <AuthFrame
      mode="login"
      title="Welcome back to ZorShour"
      subtitle="Sign in with your Email ID or your ZorShour Member ID."
      footer={
        <>
          New to ZorShour?{" "}
          <Link
            href="/app/register"
            className="font-semibold text-blue-600 underline-offset-4 hover:underline dark:text-blue-400"
          >
            Create an account
          </Link>
        </>
      }
    >
      {!isSupabaseConfigured ? (
        <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[13px] leading-relaxed text-amber-900">
          <span className="font-semibold">Supabase is not configured.</span> {SETUP_HINT}
        </p>
      ) : null}

      <UserLoginForm
        disabled={!isSupabaseConfigured}
        nextPath={nextPath}
        passwordResetSuccess={params.reset === "1"}
      />
    </AuthFrame>
  );
}
