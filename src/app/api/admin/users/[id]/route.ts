import { z } from "zod";
import { requireAdminSession } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { ApiError, badRequest, errorResponse, jsonOk, notFound, parseJson } from "@/lib/http";
import { uuidSchema } from "@/lib/validation";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const handleTransform = (value: unknown) => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.startsWith("@") ? trimmed.slice(1) : trimmed;
};

const adminUpdateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z
    .preprocess(
      (v) => (typeof v === "string" && v.trim() === "" ? null : v),
      z.string().trim().max(24).nullable().optional(),
    ),
  instagramUsername: z.preprocess(handleTransform, z.string().max(100).nullable().optional()),
  youtubeUsername: z.preprocess(handleTransform, z.string().max(100).nullable().optional()),
  emailVerified: z.boolean().optional(),
  onboardingCompleted: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const session = await requireAdminSession();
    const { id } = await context.params;
    const parsedId = uuidSchema.safeParse(id);
    if (!parsedId.success) throw badRequest("Invalid user id.");

    const input = await parseJson(request, adminUpdateUserSchema);
    const admin = createAdminSupabaseClient();

    const { data: existing, error: fetchError } = await admin
      .from("profiles")
      .select("id, role")
      .eq("id", parsedId.data)
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (!existing) throw notFound("User not found.");

    const patch: Record<string, unknown> = {};
    if (input.fullName !== undefined) patch.full_name = input.fullName;
    if (input.phone !== undefined) patch.phone = input.phone;
    if (input.instagramUsername !== undefined) patch.instagram_username = input.instagramUsername;
    if (input.youtubeUsername !== undefined) patch.youtube_username = input.youtubeUsername;
    if (input.emailVerified !== undefined) patch.email_verified = input.emailVerified;
    if (input.onboardingCompleted !== undefined) {
      patch.onboarding_completed = input.onboardingCompleted;
    }

    if (Object.keys(patch).length === 0) {
      throw badRequest("No fields provided to update.");
    }

    const { error: updateError } = await admin
      .from("profiles")
      .update(patch)
      .eq("id", parsedId.data);

    if (updateError) throw updateError;

    await admin.from("audit_log").insert({
      admin_id: session.userId,
      action: "admin_update_user",
      target_table: "profiles",
      target_id: parsedId.data,
      details: patch,
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const session = await requireAdminSession();
    const { id } = await context.params;
    const parsedId = uuidSchema.safeParse(id);
    if (!parsedId.success) throw badRequest("Invalid user id.");

    if (parsedId.data === session.userId) {
      throw new ApiError(400, "You cannot delete your own admin account.", "cannot_delete_self");
    }

    const admin = createAdminSupabaseClient();
    const { data: target } = await admin
      .from("profiles")
      .select("id, full_name, role, zorshor_id")
      .eq("id", parsedId.data)
      .maybeSingle();

    if (!target) throw notFound("User not found.");
    if (target.role === "admin") {
      throw new ApiError(403, "Admin accounts cannot be deleted from here.", "cannot_delete_admin");
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(parsedId.data);
    if (deleteError) throw deleteError;

    await admin.from("audit_log").insert({
      admin_id: session.userId,
      action: "admin_delete_user",
      target_table: "profiles",
      target_id: parsedId.data,
      details: {
        full_name: target.full_name,
        zorshor_id: target.zorshor_id ?? null,
      },
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
