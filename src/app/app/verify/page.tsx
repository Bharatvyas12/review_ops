import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/app/AuthFrame";
import { OtpForm } from "@/components/app/OtpForm";
import { UserSignOutButton } from "@/components/app/UserSignOutButton";
import { requireUserOrRedirect } from "@/lib/auth";
import { maskEmail } from "@/lib/email-otp-service";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Verify Email OTP" };

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ delivery?: string }>;
}) {
  const session = await requireUserOrRedirect("/app/verify");
  const params = await searchParams;

  if (session.profile.email_verified) {
    if (!session.profile.onboarding_completed) redirect("/app/onboarding/bank");
    redirect("/app");
  }

  return (
    <AuthFrame
      mode="onboarding"
      step={2}
      title="Verify your email ID"
      subtitle="Enter the 6-digit OTP sent to your email address to unlock Bank & PAN setup."
      footer={<UserSignOutButton className="mx-auto" />}
    >
      <OtpForm
        maskedEmail={maskEmail(session.email)}
        devConsoleHint={params.delivery === "console"}
      />
    </AuthFrame>
  );
}
