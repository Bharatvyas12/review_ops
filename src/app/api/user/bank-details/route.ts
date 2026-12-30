import { requireUserSession } from "@/lib/auth";
import { ApiError, badRequest, errorResponse, jsonOk, parseJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { serverEnv } from "@/lib/env/server";
import { bankDetailsSchema } from "@/lib/validation";
import { encryptAccountNumber, isValidAccountNumber, last4 } from "@/lib/crypto";
import { mapUserMutationError } from "@/lib/user-errors";
import { assignZorshorIdAndCompleteOnboarding } from "@/lib/zorshor-id";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    const session = await requireUserSession();

    await enforceRateLimit(request, {
      bucket: "bank-details:user",
      limit: 10,
      windowMs: 15 * 60_000,
      identifier: session.userId,
      redis: serverEnv.rateLimitRedis,
    });

    const input = await parseJson(request, bankDetailsSchema);

    if (input.completeOnboarding) {
      if (!session.profile.email_verified) {
        throw new ApiError(403, "Verify your email OTP first.", "email_unverified");
      }
      const holder =
        typeof input.accountHolderName === "string" ? input.accountHolderName.trim() : "";
      const ifsc = typeof input.ifscCode === "string" ? input.ifscCode.trim() : "";

      if (holder.length < 2) {
        throw badRequest("Bank account holder name is required.");
      }
      if (!ifsc || !/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(ifsc)) {
        throw badRequest("Enter a valid 11-character IFSC code (e.g. HDFC0001234).");
      }
      if (!input.panNumber) {
        throw badRequest("PAN card number is required for payout TDS compliance.");
      }
      if (!input.accountNumber) {
        const { data: existingBank } = await session.supabase
          .from("bank_details")
          .select("account_number_last4")
          .eq("user_id", session.userId)
          .maybeSingle();
        if (!existingBank?.account_number_last4) {
          throw badRequest("Bank account number is required.");
        }
      }
    }

    let encrypted: string | null = null;
    let last4Digits: string | null = null;

    if (input.accountNumber) {
      if (!isValidAccountNumber(input.accountNumber)) {
        throw badRequest("Account numbers are 6 to 34 digits.");
      }
      encrypted = await encryptAccountNumber(input.accountNumber);
      last4Digits = last4(input.accountNumber);
    }

    const { data, error } = await session.supabase.rpc("user_save_bank_details", {
      p_account_holder_name: input.accountHolderName ?? null,
      p_account_number_encrypted: encrypted,
      p_account_number_last4: last4Digits,
      p_ifsc_code: input.ifscCode ?? null,
      p_upi_id: input.upiId ?? null,
      p_pan_number: input.panNumber ?? null,
    });

    if (error) throw mapUserMutationError(error);

    const row = Array.isArray(data) ? data[0] : data;

    let zorshorId = session.profile.zorshor_id ?? null;
    let onboardingCompleted = Boolean(session.profile.onboarding_completed);

    if (input.completeOnboarding || (session.profile.email_verified && !onboardingCompleted)) {
      zorshorId = await assignZorshorIdAndCompleteOnboarding(
        session.userId,
        session.profile.full_name,
      );
      onboardingCompleted = true;
    }

    return jsonOk({
      bankDetails: row ?? null,
      zorshorId,
      onboardingCompleted,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
