import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

function randomDigits(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += String((bytes[i] as number) % 10);
  }
  return out;
}

/**
 * Builds a memorable ZorShour member ID based on the user's first name,
 * e.g. "Rahul Sharma" -> "ZS-RAHUL-482".
 */
export function buildZorshorIdCandidate(fullName: string, digitsCount = 3): string {
  const firstWord = fullName.trim().split(/\s+/)[0] ?? "";
  const cleaned = firstWord.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const nameSlug = (cleaned.length >= 2 ? cleaned : "USER").slice(0, 6);
  const suffix = randomDigits(digitsCount);
  return `ZS-${nameSlug}-${suffix}`;
}

export function normalizeZorshorId(raw: string): string {
  return raw.trim().toUpperCase();
}

/**
 * Generates and stores a unique zorshor_id on profiles (retrying on collision)
 * and marks onboarding_completed = true. Returns the assigned zorshor_id.
 */
export async function assignZorshorIdAndCompleteOnboarding(
  userId: string,
  fullName: string,
): Promise<string> {
  const admin = createAdminSupabaseClient();

  const { data: existing } = await admin
    .from("profiles")
    .select("zorshor_id, onboarding_completed")
    .eq("id", userId)
    .maybeSingle();

  const currentId = (existing as { zorshor_id?: string | null } | null)?.zorshor_id;
  if (currentId) {
    await admin
      .from("profiles")
      .update({ onboarding_completed: true })
      .eq("id", userId);
    return currentId;
  }

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const digits = attempt < 6 ? 3 : 4;
    const candidate = buildZorshorIdCandidate(fullName, digits);
    const { data, error } = await admin
      .from("profiles")
      .update({ zorshor_id: candidate, onboarding_completed: true })
      .eq("id", userId)
      .select("zorshor_id")
      .maybeSingle();

    if (!error && data?.zorshor_id) {
      return data.zorshor_id as string;
    }

    // Retry only on unique constraint violation (23505)
    if (error && (error as { code?: string }).code !== "23505") {
      throw error;
    }
  }

  throw new Error("Could not generate a unique ZorShour ID. Please try again.");
}
