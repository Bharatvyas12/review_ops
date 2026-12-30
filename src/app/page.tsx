import { redirect } from "next/navigation";
import { getSessionUser, isAdminProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env/public";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function RootPage() {
  if (!isSupabaseConfigured) redirect("/app/login?setup=1");

  const adminSession = await getSessionUser("admin");
  if (isAdminProfile(adminSession?.profile)) redirect("/admin");

  const userSession = await getSessionUser("user");
  redirect(userSession ? "/app" : "/app/login");
}
