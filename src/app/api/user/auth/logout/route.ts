import { NextResponse } from "next/server";
import { clearSessionCookies, createServerSupabaseClient } from "@/lib/supabase/server";
import { errorResponse } from "@/lib/http";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function POST(): Promise<Response> {
  try {
    const supabase = await createServerSupabaseClient("user");
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});

    const response = NextResponse.json(
      { ok: true, redirectTo: "/app/login" },
      { headers: { "Cache-Control": "no-store" } },
    );
    await clearSessionCookies(response, "user");
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
