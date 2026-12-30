import { requireUserSession } from "@/lib/auth";
import { ApiError, errorResponse, jsonOk } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { serverEnv } from "@/lib/env/server";
import { issueEmailOtp } from "@/lib/email-otp-service";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** Sends (or re-sends) the Email OTP code for the signed-in user. */
export async function POST(request: Request): Promise<Response> {
  try {
    const session = await requireUserSession();

    await enforceRateLimit(request, {
      bucket: "otp-send:ip",
      limit: 10,
      windowMs: 15 * 60_000,
      redis: serverEnv.rateLimitRedis,
    });

    await enforceRateLimit(request, {
      bucket: "otp-send:user",
      limit: 4,
      windowMs: 15 * 60_000,
      identifier: session.userId,
      redis: serverEnv.rateLimitRedis,
    });

    const email = session.email;
    if (!email) {
      throw new ApiError(400, "No email address found on your account.", "email_missing");
    }

    const result = await issueEmailOtp(session.userId, email, "register");

    if (!result.issued) {
      throw new ApiError(
        503,
        "Email verification is temporarily unavailable. Please configure RESEND_API_KEY.",
        "email_not_configured",
      );
    }

    return jsonOk({
      ok: true,
      delivered: result.delivered,
      emailConfigured: result.emailConfigured,
      maskedEmail: result.maskedEmail,
      expiresAt: result.expiresAt,
      devNotice: !result.emailConfigured && !serverEnv.isProduction ? "email_not_configured_dev" : null,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
