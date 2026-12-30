import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ApiError, errorResponse, jsonOk, parseJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { serverEnv } from "@/lib/env/server";
import { userLoginSchema } from "@/lib/validation";
import { resolveUserByIdentifier } from "@/lib/resolve-user-email";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** Same generic message for a wrong password and an unknown account. */
const GENERIC_FAILURE = "Invalid email / ZorShour ID or password.";

async function hashIdentifier(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function POST(request: Request): Promise<Response> {
  try {
    await enforceRateLimit(request, {
      bucket: "userlogin:ip",
      limit: 10,
      windowMs: 60_000,
      redis: serverEnv.rateLimitRedis,
    });

    const { identifier, password } = await parseJson(request, userLoginSchema);

    await enforceRateLimit(request, {
      bucket: "userlogin:account",
      limit: 8,
      windowMs: 15 * 60_000,
      identifier: await hashIdentifier(identifier.toLowerCase()),
      redis: serverEnv.rateLimitRedis,
    });

    let loginEmail = identifier;

    if (!identifier.includes("@")) {
      const resolved = await resolveUserByIdentifier(identifier);
      if (!resolved) {
        throw new ApiError(401, GENERIC_FAILURE, "invalid_credentials");
      }
      loginEmail = resolved.email;
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail.toLowerCase(),
      password,
    });

    if (error || !data.user) {
      throw new ApiError(401, GENERIC_FAILURE, "invalid_credentials");
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, email_verified, onboarding_completed")
      .eq("id", data.user.id)
      .maybeSingle();

    const isAdmin = profile?.role === "admin";
    let redirectTo = "/app";
    if (isAdmin) {
      redirectTo = "/admin";
    } else if (!profile?.email_verified) {
      redirectTo = "/app/verify";
    } else if (!profile?.onboarding_completed) {
      redirectTo = "/app/onboarding/bank";
    }

    return jsonOk({
      ok: true,
      redirectTo,
      emailVerified: Boolean(profile?.email_verified),
      onboardingCompleted: Boolean(profile?.onboarding_completed),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
