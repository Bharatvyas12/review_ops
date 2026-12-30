import { requireUserSession } from "@/lib/auth";
import { ApiError, errorResponse, jsonOk, parseJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { serverEnv } from "@/lib/env/server";
import { otpVerifySchema } from "@/lib/validation";
import { verifyEmailOtp, type EmailOtpVerificationStatus } from "@/lib/email-otp-service";

export const runtime = "edge";
export const dynamic = "force-dynamic";

function failureFor(status: EmailOtpVerificationStatus): ApiError {
  switch (status) {
    case "expired":
      return new ApiError(400, "That code has expired. Request a new one.", "otp_expired");
    case "too_many_attempts":
      return new ApiError(429, "Too many attempts. Request a new code.", "otp_attempts_exceeded");
    case "missing":
      return new ApiError(400, "Request a new code to continue.", "otp_missing");
    default:
      return new ApiError(400, "That code is not correct.", "otp_invalid");
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const session = await requireUserSession();

    await enforceRateLimit(request, {
      bucket: "otp-verify:user",
      limit: 10,
      windowMs: 15 * 60_000,
      identifier: session.userId,
      redis: serverEnv.rateLimitRedis,
    });

    const input = await parseJson(request, otpVerifySchema);
    const status = await verifyEmailOtp(session.userId, "register", input.code);

    if (status !== "verified") throw failureFor(status);

    return jsonOk({
      ok: true,
      emailVerified: true,
      redirectTo: session.profile.onboarding_completed ? "/app" : "/app/onboarding/bank",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
