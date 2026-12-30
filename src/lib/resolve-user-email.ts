import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { normalizeZorshorId } from "@/lib/zorshor-id";

/**
 * Resolves either an email address or a ZorShour ID (e.g. ZS-RAHUL-482) to
 * { userId, email }. Returns null if not found.
 */
export async function resolveUserByIdentifier(
  rawIdentifier: string,
): Promise<{ userId: string; email: string } | null> {
  const trimmed = rawIdentifier.trim();
  if (!trimmed) return null;

  const admin = createAdminSupabaseClient();

  if (trimmed.includes("@")) {
    const email = trimmed.toLowerCase();
    // Look up auth user via listUsers (filtered client-side; capped at 1000 per page).
    let page = 1;
    while (page <= 10) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error || !data?.users?.length) break;
      const match = data.users.find((u) => u.email?.toLowerCase() === email);
      if (match && match.email) {
        return { userId: match.id, email: match.email };
      }
      if (data.users.length < 1000) break;
      page += 1;
    }
    return null;
  }

  const normalizedId = normalizeZorshorId(trimmed);
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .ilike("zorshor_id", normalizedId)
    .maybeSingle();

  if (!profile?.id) return null;

  const { data: authUser } = await admin.auth.admin.getUserById(profile.id);
  const email = authUser.user?.email;
  if (!email) return null;

  return { userId: profile.id, email };
}
