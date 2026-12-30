import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, jsonOk, parseJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { serverEnv } from "@/lib/env/server";
import { forgotPasswordResetSchema } from "@/lib/validation";
import { resolveUserByIdentifier } from "@/lib/resolve-user-email";
import { verifyEmailOtp } from "@/lib/email-otp-service";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    await enforceRateLimit(request, {
      bucket: "forgot-pw-reset:ip",
      limit: 10,
      windowMs: 15 * 60_000,
      redis: serverEnv.rateLimitRedis,
    });

    const { identifier, code, newPassword } = await parseJson(request, forgotPasswordResetSchema);

    await enforceRateLimit(request, {
      bucket: "forgot-pw-reset:id",
      limit: 6,
      windowMs: 15 * 60_000,
      identifier: identifier.toLowerCase(),
      redis: serverEnv.rateLimitRedis,
    });

    const user = await resolveUserByIdentifier(identifier);
    if (!user) {
      throw new ApiError(400, "Invalid verification code or account.", "otp_invalid");
    }

    const status = await verifyEmailOtp(user.userId, "reset_password", code);
    if (status === "expired") {
      throw new ApiError(400, "That code has expired. Request a new one.", "otp_expired");
    }
    if (status === "too_many_attempts") {
      throw new ApiError(429, "Too many wrong attempts. Request a new code.", "otp_attempts_exceeded");
    }
    if (status !== "verified") {
      throw new ApiError(400, "Invalid verification code or account.", "otp_invalid");
    }

    const admin = createAdminSupabaseClient();
    const { error: updateError } = await admin.auth.admin.updateUserById(user.userId, {
      password: newPassword,
      email_confirm: true,
    });
    if (updateError) throw updateError;

    return jsonOk({ ok: true, redirectTo: "/app/login?reset=1" });
  } catch (error) {
    return errorResponse(error);
  }
}
