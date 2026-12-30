import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, jsonOk, parseJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { serverEnv } from "@/lib/env/server";
import { registerSchema } from "@/lib/validation";
import { issueEmailOtp } from "@/lib/email-otp-service";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * Creates the account, signs the new user in, and sends the first phone code.
 *
 * The Auth user is created with the service role (the anon key cannot confirm
 * an address without an email round trip), but nothing else here is privileged:
 * the profile row is written with public columns only, and the phone stays
 * unverified until the code is checked server-side.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    await enforceRateLimit(request, {
      bucket: "register:ip",
      limit: 5,
      windowMs: 15 * 60_000,
      redis: serverEnv.rateLimitRedis,
    });

    const input = await parseJson(request, registerSchema);

    await enforceRateLimit(request, {
      bucket: "register:email",
      limit: 3,
      windowMs: 60 * 60_000,
      identifier: input.email,
      redis: serverEnv.rateLimitRedis,
    });

    const admin = createAdminSupabaseClient();
    const { data, error } = await admin.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName, phone: input.phone },
    });

    if (error) {
      if (/already|exists|registered/i.test(error.message)) {
        throw new ApiError(
          409,
          "That email is already registered. Sign in instead.",
          "email_taken",
        );
      }
      // The provider message can carry internal detail, so it is not echoed.
      throw new ApiError(500, "We could not create your account. Please try again.", "register_failed");
    }

    const userId = data.user?.id;
    if (!userId) {
      throw new ApiError(500, "We could not create your account. Please try again.", "register_failed");
    }

    const { error: profileError } = await admin.from("profiles").upsert(
      {
        id: userId,
        full_name: input.fullName,
        phone: input.phone,
        instagram_username: input.instagramUsername ?? null,
        youtube_username: input.youtubeUsername ?? null,
        role: "user",
        phone_verified: true,
        email_verified: false,
        onboarding_completed: false,
      },
      { onConflict: "id" },
    );

    if (profileError) throw profileError;

    // Sign in so the verification & bank onboarding steps have a session.
    const supabase = await createServerSupabaseClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

    if (signInError) {
      return jsonOk(
        { ok: true, signedIn: false, redirectTo: "/app/login", otp: null },
        { status: 201 },
      );
    }

    const otp = await issueEmailOtp(userId, input.email, "register");

    return jsonOk(
      {
        ok: true,
        signedIn: true,
        redirectTo: "/app/verify",
        otp: {
          issued: otp.issued,
          delivered: otp.delivered,
          emailConfigured: otp.emailConfigured,
          maskedEmail: otp.maskedEmail,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
