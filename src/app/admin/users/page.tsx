import type { Metadata } from "next";
import { requireAdminOrRedirect } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { UsersPanel, type AdminUserCardItem } from "@/components/admin/UsersPanel";
import type { BankDetailsMasked, OrderWithRelations, ProfileRow } from "@/lib/types";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const { supabase } = await requireAdminOrRedirect();

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, phone, phone_verified, email_verified, onboarding_completed, zorshor_id, role, created_at, instagram_username, youtube_username",
    )
    .eq("role", "user")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw error;

  const profiles = (data ?? []) as ProfileRow[];
  const userIds = profiles.map((profile) => profile.id);

  const emailById = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: authUsers } = await createAdminSupabaseClient().auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    for (const user of authUsers?.users ?? []) {
      if (user.email) emailById.set(user.id, user.email);
    }
  }

  const [ordersResult, banksResult] = await Promise.all([
    userIds.length
      ? supabase
          .from("orders")
          .select("id, user_id, status, product:products(cashback_amount)")
          .in("user_id", userIds)
      : Promise.resolve({ data: [] }),
    userIds.length
      ? supabase
          .from("bank_details")
          .select("user_id, account_number_last4, ifsc_code, pan_number")
          .in("user_id", userIds)
      : Promise.resolve({ data: [] }),
  ]);

  const stats = new Map<string, { total: number; paidAmount: number }>();
  for (const order of (ordersResult.data ?? []) as unknown as Pick<
    OrderWithRelations,
    "id" | "user_id" | "status" | "product"
  >[]) {
    const entry = stats.get(order.user_id) ?? { total: 0, paidAmount: 0 };
    entry.total += 1;
    if (order.status === "paid") {
      entry.paidAmount += Number(order.product?.cashback_amount ?? 0);
    }
    stats.set(order.user_id, entry);
  }

  const bankByUser = new Map<string, Pick<BankDetailsMasked, "account_number_last4" | "ifsc_code" | "pan_number">>();
  for (const b of (banksResult.data ?? []) as Pick<
    BankDetailsMasked,
    "user_id" | "account_number_last4" | "ifsc_code" | "pan_number"
  >[]) {
    bankByUser.set(b.user_id, b);
  }

  const items: AdminUserCardItem[] = profiles.map((p) => {
    const userStats = stats.get(p.id) ?? { total: 0, paidAmount: 0 };
    const bank = bankByUser.get(p.id);
    return {
      id: p.id,
      zorshorId: p.zorshor_id ?? null,
      fullName: p.full_name,
      email: emailById.get(p.id) ?? null,
      phone: p.phone ?? null,
      emailVerified: Boolean(p.email_verified),
      onboardingCompleted: Boolean(p.onboarding_completed),
      instagramUsername: p.instagram_username ?? null,
      youtubeUsername: p.youtube_username ?? null,
      panNumber: bank?.pan_number ?? null,
      accountLast4: bank?.account_number_last4 ?? null,
      ifscCode: bank?.ifsc_code ?? null,
      totalOrders: userStats.total,
      paidAmount: userStats.paidAmount,
      createdAt: p.created_at,
    };
  });

  return (
    <>
      <PageHeader
        title="Users"
        description="Registered ZorShour users, KYC status, social handles, and payout details."
      />
      <UsersPanel users={items} />
    </>
  );
}
