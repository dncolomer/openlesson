import { NextResponse } from "next/server";
import { validateProductionEnv } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Lightweight health endpoint. Never returns secret values — only boolean
 * readiness flags and names of missing required env vars.
 */
export async function GET() {
  const envStatus = validateProductionEnv();
  return NextResponse.json(
    {
      ok: true,
      status: envStatus.ok ? "ready" : "degraded",
      env: {
        configured: envStatus.ok,
        missingCount: envStatus.missing.length,
        missing: process.env.NODE_ENV === "production" ? undefined : envStatus.missing,
      },
      features: envStatus.features,
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
