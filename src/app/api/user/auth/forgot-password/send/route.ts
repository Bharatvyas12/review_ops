import { ApiError, errorResponse, jsonOk, parseJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { serverEnv } from "@/lib/env/server";
import { forgotPasswordSendSchema } from "@/lib/validation";
import { resolveUserByIdentifier } from "@/lib/resolve-user-email";
import { issueEmailOtp } from "@/lib/email-otp-service";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    await enforceRateLimit(request, {
      bucket: "forgot-pw-send:ip",
      limit: 8,
      windowMs: 15 * 60_000,
      redis: serverEnv.rateLimitRedis,
    });

    const { identifier } = await parseJson(request, forgotPasswordSendSchema);

    await enforceRateLimit(request, {
      bucket: "forgot-pw-send:id",
      limit: 4,
      windowMs: 15 * 60_000,
      identifier: identifier.toLowerCase(),
      redis: serverEnv.rateLimitRedis,
    });

    const user = await resolveUserByIdentifier(identifier);
    let emailConfigured = true;

    if (user) {
      const result = await issueEmailOtp(user.userId, user.email, "reset_password");
      emailConfigured = result.emailConfigured;
      if (!result.issued) {
        throw new ApiError(
          503,
          "Email OTP delivery is not configured yet. Please contact support.",
          "email_not_configured",
        );
      }
    }

    // Never reveal whether an account exists for the given email / ZorShour ID.
    return jsonOk({
      ok: true,
      emailConfigured,
      message: "If an account matches that email or ZorShour ID, a 6-digit code has been sent.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
