import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { invokeExtendedCommand } from "@/lib/extended-commands/invoke";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "Invalid JSON body");
  }
  const result = await invokeExtendedCommand({ request: req, body });
  if ("error" in result) return result.error;
  return NextResponse.json(result.response, { status: result.httpStatus });
}
