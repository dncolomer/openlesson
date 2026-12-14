import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { sameOriginFetchSiteAllowed } from "@/lib/extended-commands/csrf";
import { commandsJsonForForm, draftProblemCommands } from "@/lib/extended-commands/authoring-draft";
import { serializeProblemCommandsConfig } from "@/lib/extended-commands";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!sameOriginFetchSiteAllowed(req)) {
    return jsonError(403, "Cross-site drafts are refused");
  }
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonError(400, "Invalid JSON body");
  }
  const drafted = await draftProblemCommands({
    title: typeof body.title === "string" ? body.title : typeof body.name === "string" ? body.name : "",
    problem:
      typeof body.problem === "string"
        ? body.problem
        : typeof body.challenge === "string"
          ? body.challenge
          : "",
  });
  return NextResponse.json({
    commands: serializeProblemCommandsConfig(drafted.config),
    json: commandsJsonForForm(drafted.config),
    source: drafted.source,
  });
}
