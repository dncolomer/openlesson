/**
 * Verification session start: prepares the session branch field for a protocol.
 * Uses the protocol's author seed (`verify_flows.answers_model_seed`) when
 * present; otherwise asks the embeddings host for a tree.
 */
import { after, NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { ensureProtocolAnswersModelSeed } from "@/lib/protocols/ensure-answers-model-seed";
import { guardSessionRoute } from "@/lib/api/require-auth";
import { entryQueryParamsFromBody } from "@/lib/guest-link-access";
import { exactProblemOpeningWork } from "@/lib/session-opening-work";
import {
  flowOpeningCanvasHasContent,
  parseFlowOpeningCanvasScene,
} from "@/lib/work-canvas/flow-opening-canvas";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";
import { studentSessionModelFromAuthorSeed } from "@/lib/author-unsys-model";
import {
  authorSeedSessionIdFromPreparePlan,
  definitionFlowTokenFromPreparePlan,
  planSessionBranchPrepare,
  type SessionBranchPrepareInput,
} from "@/lib/session-branch-prepare";
import {
  continueSessionBranchModel,
  generateSessionBranchOpening,
  type SessionBranchContinuation,
} from "@/lib/session-branch-model-generate";
import { openingWorkFromArtifactProblem } from "@/lib/protocols/flow-problem-generate";
import { serializeFlowUnsysSeed, flowUnsysSeedFromModel } from "@/lib/flow-unsys-seed";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { resolveTapSessionAccess } from "@/lib/verify-session/verify-session-auth";
import {
  getVerificationFlowById,
  getVerificationFlowByToken,
} from "@/lib/protocols/verification-flow-repository";
import type { FlowArtifact } from "@/lib/protocols/flow-artifacts";

export const runtime = "nodejs";
export const maxDuration = 300;

type OpeningGenerateContext = {
  kind?: "verification";
  problem?: string;
  artifacts?: FlowArtifact[];
  fileIds?: string[];
  exactProblemOnCanvas?: boolean;
  openingCanvasScene?: IleWorkCanvasScene | null;
  generateProblemOnOpen?: boolean;
};

async function openingWorkPayload(
  plan: { chapterTitle?: string; chapterBrief?: string },
  generateContext: OpeningGenerateContext,
): Promise<{
  openingWork: string;
  openingWorkExact: boolean;
  openingCanvasScene: IleWorkCanvasScene | null;
}> {
  const openingCanvasScene = parseFlowOpeningCanvasScene(generateContext.openingCanvasScene);
  if (flowOpeningCanvasHasContent(openingCanvasScene)) {
    return { openingWork: "", openingWorkExact: false, openingCanvasScene };
  }
  const generated = await openingWorkFromArtifactProblem({
    generateProblemOnOpen: Boolean(generateContext.generateProblemOnOpen),
    exactProblemOnCanvas: Boolean(generateContext.exactProblemOnCanvas),
    artifacts: generateContext.artifacts,
    name: plan.chapterTitle,
    problem: generateContext.problem || plan.chapterBrief,
  });
  if (generated?.openingWork) {
    return {
      openingWork: generated.openingWork,
      openingWorkExact: generated.openingWorkExact,
      openingCanvasScene: null,
    };
  }
  if (generateContext.exactProblemOnCanvas) {
    const openingWork = exactProblemOpeningWork(
      generateContext.problem || plan.chapterBrief || plan.chapterTitle,
    );
    if (openingWork) return { openingWork, openingWorkExact: true, openingCanvasScene: null };
  }
  return { openingWork: "", openingWorkExact: false, openingCanvasScene: null };
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const body =
      raw && typeof raw === "object" && !Array.isArray(raw)
        ? (raw as SessionBranchPrepareInput & Record<string, unknown>)
        : {};
    const plan = planSessionBranchPrepare({
      ...body,
      entryQueryParams: entryQueryParamsFromBody(body),
    });
    if (plan.kind === "missing-material") return jsonError(400, "A chapter is required.");
    if (plan.kind === "none") return jsonError(400, "A session is required.");

    if (plan.kind === "verification") {
      const flow = await getVerificationFlowByToken(plan.token);
      if (!flow) return jsonError(404, "Verification flow not found");
    } else if (plan.kind === "workspace") {
      const access = await resolveTapSessionAccess({
        privateToken: plan.privateToken || undefined,
        tapSessionId: plan.tapSessionId || undefined,
        focusSessionId: plan.sessionId || null,
        entryQueryParams: plan.entryQueryParams,
      });
      if ("error" in access) return jsonError(access.status, access.error);
    } else {
      const auth = await guardSessionRoute(plan.sessionId, {
        requireSessionId: true,
      });
      if (!auth.ok) return auth.response;
    }

    let generateContext: OpeningGenerateContext = {};
    const material = {
      chapterTitle: plan.chapterTitle,
      chapterBrief: plan.chapterBrief,
    };

    let flowId = "";
    let flowSeed: unknown = null;

    try {
      const tokened = definitionFlowTokenFromPreparePlan(plan);
      if (tokened?.kind === "verification") {
        const flow = await getVerificationFlowByToken(tokened.token);
        if (flow) {
          flowId = String(flow.id || "");
          flowSeed = flow.answersModelSeed ?? null;
          generateContext = {
            kind: "verification",
            problem: flow.topic,
            artifacts: flow.artifacts,
            exactProblemOnCanvas: flow.exactProblemOnCanvas,
            openingCanvasScene: flow.openingCanvasScene,
            generateProblemOnOpen: flow.generateProblemOnOpen,
          };
        }
      }
    } catch {
      /* flow lookup is optional context */
    }

    if (body.phase !== "continue") {
      try {
        if (!flowId) {
          const sessionId = authorSeedSessionIdFromPreparePlan(plan);
          if (sessionId) {
            const supabase = createAdminClient();
            const { data: sessionRow } = await supabase
              .from("sessions")
              .select("metadata, verify_flow_id")
              .eq("id", sessionId)
              .maybeSingle();
            flowId = String(sessionRow?.verify_flow_id || "").trim();
            const meta =
              sessionRow?.metadata && typeof sessionRow.metadata === "object"
                ? (sessionRow.metadata as Record<string, unknown>)
                : null;
            if (meta?.exactProblemOnCanvas === true) {
              generateContext = { ...generateContext, exactProblemOnCanvas: true };
            }
            if (meta?.openingCanvasScene) {
              generateContext = {
                ...generateContext,
                openingCanvasScene: parseFlowOpeningCanvasScene(meta.openingCanvasScene),
              };
            }
            if (meta?.generateProblemOnOpen === true) {
              generateContext = { ...generateContext, generateProblemOnOpen: true };
            }
          }
        }
        if (flowId && !flowSeed) {
          const verify = await getVerificationFlowById(flowId);
          if (verify) {
            flowSeed = verify.answersModelSeed ?? null;
            generateContext = {
              kind: "verification",
              problem: verify.topic,
              artifacts: verify.artifacts,
              exactProblemOnCanvas: verify.exactProblemOnCanvas,
              openingCanvasScene: verify.openingCanvasScene,
              generateProblemOnOpen: verify.generateProblemOnOpen,
            };
          }
        }
        const seeded = studentSessionModelFromAuthorSeed(flowSeed);
        if (seeded) {
          const opening = await openingWorkPayload(plan, generateContext);
          return NextResponse.json({
            model: seeded,
            continuation: null,
            done: true,
            seeded: true,
            ...opening,
          });
        }
      } catch {
        /* Fall through to on-the-fly opening. */
      }
    }

    if (body.phase === "continue") {
      const continuation = body.continuation;
      if (!continuation || typeof continuation !== "object" || Array.isArray(continuation)) {
        return jsonError(400, "A chapter is required.");
      }
      const prepared = await continueSessionBranchModel({
        ...material,
        ...generateContext,
        continuation: continuation as SessionBranchContinuation,
      });
      if (!prepared.ok) return jsonError(502, prepared.error);
      return NextResponse.json({
        model: prepared.model,
        continuation: prepared.continuation,
        done: prepared.done,
      });
    }

    if (flowId) {
      after(() => {
        void ensureProtocolAnswersModelSeed(flowId);
      });
      return NextResponse.json({ preparing: true }, { status: 202 });
    }

    const prepared = await generateSessionBranchOpening({
      ...material,
      ...generateContext,
    });
    if (!prepared.ok) return jsonError(502, prepared.error);
    if (flowId) {
      try {
        const seed = flowUnsysSeedFromModel(prepared.model, prepared.embeddingsModelId);
        if (seed) {
          const supabase = createAdminClient();
          await supabase
            .from("verify_flows")
            .update({ answers_model_seed: serializeFlowUnsysSeed(seed) as Json })
            .eq("id", flowId)
            .is("answers_model_seed", null);
        }
      } catch {
        /* Cache write is best-effort; the session still receives the tree. */
      }
    }
    const opening = await openingWorkPayload(plan, generateContext);
    return NextResponse.json({
      model: prepared.model,
      continuation: null,
      done: true,
      embeddingsModelId: prepared.embeddingsModelId ?? null,
      ...opening,
    });
  } catch (error) {
    console.error("[verify/session/branch-model]", error);
    return jsonError(500, "The field could not be prepared.");
  }
}
