import { NextRequest, NextResponse } from "next/server";
import { getAppOrigin } from "@/lib/app-url";
import { buildV3OpenApiSpec } from "@/lib/pow-api/openapi";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const origin = getAppOrigin(req);
  const spec = buildV3OpenApiSpec(origin);
  return NextResponse.json(spec, {
    headers: {
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
