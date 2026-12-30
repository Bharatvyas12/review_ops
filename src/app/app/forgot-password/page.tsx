import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/app/AuthFrame";
import { ForgotPasswordForm } from "@/components/app/ForgotPasswordForm";
import { getSessionUser } from "@/lib/auth";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Forgot Password" };

export default async function ForgotPasswordPage() {
  const session = await getSessionUser();
  if (session?.profile) redirect("/app");

  return (
    <AuthFrame
      mode="forgot"
      title="Reset your password"
      subtitle="Verify your identity with a 6-digit OTP sent to your registered email."
      footer={
        <>
          Remembered your password?{" "}
          <Link
            href="/app/login"
            className="font-semibold text-blue-600 underline-offset-4 hover:underline dark:text-blue-400"
          >
            Back to sign in
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthFrame>
  );
}
