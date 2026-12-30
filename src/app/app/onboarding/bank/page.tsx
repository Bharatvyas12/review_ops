import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/app/AuthFrame";
import { OnboardingBankForm } from "@/components/app/OnboardingBankForm";
import { UserSignOutButton } from "@/components/app/UserSignOutButton";
import { requireEmailVerifiedOnlyOrRedirect } from "@/lib/auth";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Add Bank & PAN Details" };

export default async function OnboardingBankPage() {
  const session = await requireEmailVerifiedOnlyOrRedirect("/app/onboarding/bank");

  if (session.profile.onboarding_completed && session.profile.zorshor_id) {
    redirect("/app");
  }

  const { data: existingBank } = await session.supabase
    .from("bank_details")
    .select("account_holder_name")
    .eq("user_id", session.userId)
    .maybeSingle();

  return (
    <AuthFrame
      mode="onboarding"
      step={3}
      title="Add Bank & PAN Details"
      subtitle="Final step to confirm your ZorShour registration and receive your ZorShour Member ID."
      footer={<UserSignOutButton className="mx-auto" />}
    >
      <OnboardingBankForm
        userName={session.profile.full_name}
        initialHolderName={(existingBank as { account_holder_name?: string | null } | null)?.account_holder_name}
      />
    </AuthFrame>
  );
}
