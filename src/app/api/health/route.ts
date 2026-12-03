import { jsonOk } from "@/lib/http";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  return jsonOk({
    ok: true,
    service: "reviewsys-api",
    timestamp: new Date().toISOString(),
  });
}
