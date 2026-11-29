import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { getInterfaceTokenByRaw } from "@/lib/interface-tokens";
import { parseFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";
import { getVerificationFlowById, runVerificationCommand } from "@/lib/protocols/verification-flow-repository";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ token: string }>;
}

export async function POST(req: NextRequest, { params }: RouteProps) {
  const { token } = await params;
  const record = await getInterfaceTokenByRaw(token);
  if (!record || record.kind !== "prepare_board" || !record.protocolId) {
    return jsonError(404, "Prepare link not found", "not_found");
  }
  const protocol = await getVerificationFlowById(record.protocolId);
  if (!protocol) return jsonError(404, "Protocol not found", "not_found");
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const scene = parseFlowOpeningCanvasScene(
    body.opening_canvas_scene ?? body.openingCanvasScene ?? body.scene,
  );
  const ownerUserId = String(protocol.ownerUserId || "").trim();
  if (!ownerUserId) return jsonError(400, "Protocol has no owner", "validation_error");
  const result = await runVerificationCommand({
    type: "update",
    flowId: protocol.id,
    ownerUserId,
    openingCanvasScene: scene,
  });
  if (!result.ok) {
    return jsonError(400, "Failed to save starting board", "validation_error");
  }
  return NextResponse.json({ ok: true, protocol_id: protocol.id });
}
