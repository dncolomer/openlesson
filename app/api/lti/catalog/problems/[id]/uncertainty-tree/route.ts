import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { getFlowcfgProblemUncertaintyTree } from "@/lib/flowcfg-embeddings-api";
import { readLtiInstructorSession } from "@/lib/lti/request-session";
import { presentUncertaintyTreeView } from "@/lib/uncertainty-tree-view";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ id: string }>;
}

/**
 * Professor read-only tree. GET the service-generated tree; never POST one.
 */
export async function GET(req: NextRequest, { params }: RouteProps) {
  try {
    const session = await readLtiInstructorSession(req);
    if (!session?.instructor) return jsonError(403, "Instructor launch required");
    const { id } = await params;
    const problemId = String(id || "").trim();
    if (!problemId) return jsonError(400, "Catalog problem is required");
    const fetched = await getFlowcfgProblemUncertaintyTree(problemId);
    if (!fetched.ok) {
      if (fetched.status === 404) return jsonError(404, "The uncertainty tree was not found.");
      return jsonError(502, "The uncertainty tree could not be loaded.");
    }
    const view = presentUncertaintyTreeView(fetched.tree);
    if (!view) return jsonError(502, "The uncertainty tree could not be displayed.");
    return NextResponse.json(view);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The uncertainty tree could not be loaded.";
    return jsonError(500, message);
  }
}
