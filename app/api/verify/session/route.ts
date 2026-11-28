import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return jsonError(401, "Not authenticated");

  const protocolId = req.nextUrl.searchParams.get("protocolId");
  const select = "id, status, created_at, kind, verify_flow_id, guest_link";
  let query = supabase
    .from("sessions")
    .select(select)
    .eq("user_id", user.id)
    .eq("kind", "verify");
  if (protocolId) {
    query = query.eq("verify_flow_id", protocolId);
  }
  const verify = await query.order("created_at", { ascending: false }).limit(10);
  if (verify.error) return jsonError(500, verify.error.message);
  return NextResponse.json({ tapSessions: verify.data || [] });
}
