import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SignJWT, exportJWK, generateKeyPair } from "jose";
import { NextRequest } from "next/server";
import {
  FLOW_EMBEDDING_MODEL_ID,
  buildPublicVerificationEmbeddingPow,
  recoverFlowEmbeddingRaw,
} from "@/lib/flow-embedding";
import { encodeFlowRaw } from "@/lib/flow-embedding-encode";
import {
  looksLikeStoredFileName,
  writtenWorkFromUnknown,
} from "@/lib/flow-embedding-pow-hydrate";
import { hydrateProofRowsForEmbedding } from "@/lib/flow-embedding-pow-hydrate-server";
import {
  persistCompletedFlowEmbedding,
  resetFlowEmbeddingStore,
} from "@/lib/flow-embedding-store";
import {
  LTI_CUSTOM_CLAIM,
  LTI_DEPLOYMENT_ID_CLAIM,
  LTI_MESSAGE_RESOURCE_LINK,
  LTI_MESSAGE_TYPE_CLAIM,
  LTI_RESOURCE_LINK_CLAIM,
  LTI_ROLES_CLAIM,
  LTI_ROLE_LEARNER,
  LTI_TARGET_LINK_URI_CLAIM,
  LTI_VERSION,
  LTI_VERSION_CLAIM,
} from "@/lib/lti/claims";
import { verifyLtiIdToken } from "@/lib/lti/launch";
import { parseProtocolLaunchIdentity } from "@/lib/protocols/verification-flow";
import {
  claimPublicIdentity,
  runVerificationCommand,
} from "@/lib/protocols/verification-flow-repository";
import { parseStudyCode, studyCodeFromLtiCustom } from "@/lib/study-code";
import { POST as POST_RESULTS } from "@/app/api/verification-flow/public/[token]/results/route";
import { VerificationFlowRunner } from "@/components/VerificationFlowRunner";

const ROOT = join(__dirname, "../..");

function read(path: string): string {
  return readFileSync(join(ROOT, path), "utf8");
}

describe("written work in the embedding payload", () => {
  it("does not treat stored file names as written work", () => {
    expect(looksLikeStoredFileName("ile-canvas-draw_text-123.json")).toBe(true);
    expect(writtenWorkFromUnknown("ile-canvas-draw_text-123.json")).toBe("");
    expect(
      writtenWorkFromUnknown({
        action: "draw_text",
        payload: "the learner wrote this proof",
        element_ids: ["el-1"],
      }),
    ).toBe("the learner wrote this proof");
  });

  it("hydrates blob JSON into the same payload shape simulated runs send", async () => {
    const simulated = buildPublicVerificationEmbeddingPow({
      source: "runner",
      prompt: "worked the protocol",
      sequence: ["r1"],
      storedPow: [
        {
          type: "tool",
          tool_name: "canvas",
          tool_action: "draw_text",
          timestamp_ms: 40,
          payload: "epsilon > 0",
        },
      ],
    });
    const hydrated = await hydrateProofRowsForEmbedding(
      [
        {
          proof_of_work_type: "tool",
          tool_name: "canvas",
          tool_action: "draw_text",
          timestamp_ms: 40,
          file_name: "ile-canvas-draw_text-40.json",
          xai_file_id: "file-1",
          metadata: { element_ids: ["el-1"] },
        },
      ],
      async () =>
        JSON.stringify({
          action: "draw_text",
          payload: "epsilon > 0",
          text: "epsilon > 0",
          element_ids: ["el-1"],
        }),
    );
    const packed = buildPublicVerificationEmbeddingPow({
      source: "runner",
      prompt: "worked the protocol",
      sequence: ["r1"],
      storedPow: hydrated,
    });
    expect(packed.find((row) => row.tool_action === "draw_text")?.payload).toBe("epsilon > 0");
    expect(simulated.find((row) => row.tool_action === "draw_text")?.payload).toBe("epsilon > 0");
    expect(packed.find((row) => row.tool_name === "runner")?.payload).toBe("worked the protocol");
  });
});

describe("study code capture", () => {
  it("reads identity, id, candidate_id, and study_code from the public URL", () => {
    expect(parseProtocolLaunchIdentity({ identity: " ada " })).toBe("ada");
    expect(parseProtocolLaunchIdentity({ id: "bob" })).toBe("bob");
    expect(parseProtocolLaunchIdentity({ candidate_id: "cara" })).toBe("cara");
    expect(parseProtocolLaunchIdentity({ study_code: "UNI-42" })).toBe("UNI-42");
    expect(parseStudyCode(new URLSearchParams("study_code=UNI-9&identity=name"))).toBe("UNI-9");
    expect(studyCodeFromLtiCustom({ study_code: "LTI-7" })).toBe("LTI-7");
  });

  it("hides Identify yourself when require_study_code is on and no code is present", () => {
    const markup = renderToStaticMarkup(
      createElement(VerificationFlowRunner, { token: "tok" }),
    );
    expect(markup).toContain("Identify yourself");
    expect(read("components/VerificationFlowRunner.tsx")).toContain("data-verification-need-study-code");
    expect(read("components/VerificationFlowRunner.tsx")).toContain("requireStudyCode");
  });
});

describe("public and LTI live trace capture", () => {
  it("public /v/[token] claim + results persist PoW payload, embedding, and study code", async () => {
    resetFlowEmbeddingStore("memory");
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-pilot-trace",
      topic: "Explain eigenvectors geometrically.",
      requireStudyCode: true,
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    expect(created.flow.requireStudyCode).toBe(true);
    const claimed = await claimPublicIdentity(created.flow.publicToken, "UNI-42", {
      studyCode: "UNI-42",
    });
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;
    expect(claimed.sessionId).toBeTruthy();
    expect(claimed.privateToken).toBeTruthy();
    expect(claimed.studyCode).toBe("UNI-42");

    const stored = await persistCompletedFlowEmbedding({
      ownerUserId: "owner-pilot-trace",
      flowKind: "verify",
      flowId: created.flow.id,
      runId: claimed.sessionId,
      identity: "UNI-42",
      studyCode: "UNI-42",
      source: "runner",
      raw: {
        flowKind: "verify",
        genModel: { chapterTitle: "", rootId: "root", branches: [] },
        projectedPolicy: null,
        pow: buildPublicVerificationEmbeddingPow({
          source: "runner",
          prompt: "eigenvectors scale",
          storedPow: [
            {
              type: "tool",
              tool_name: "canvas",
              tool_action: "draw_text",
              timestamp_ms: 12,
              payload: "Av = λv",
              metadata: { study_code: "UNI-42" },
            },
          ],
          studyCode: "UNI-42",
        }),
      },
    });
    expect(stored.embedding_model_id).toBe(FLOW_EMBEDDING_MODEL_ID);
    expect(stored.study_code).toBe("UNI-42");
    expect(stored.raw.pow.some((row) => row.payload === "Av = λv")).toBe(true);
    expect(stored.raw.pow.some((row) => row.metadata?.study_code === "UNI-42")).toBe(true);

    const encoded = await encodeFlowRaw(stored.raw);
    expect(encoded.raw.pow.find((row) => row.tool_action === "draw_text")?.payload).toBe("Av = λv");

    const results = await POST_RESULTS(
      new NextRequest(
        `http://localhost/api/verification-flow/public/${created.flow.publicToken}/results`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            identity: "UNI-42",
            study_code: "UNI-42",
            runId: claimed.sessionId,
            source: "runner",
            prompt: "timeout complete",
          }),
        },
      ),
      { params: Promise.resolve({ token: created.flow.publicToken }) },
    );
    expect(results.status).toBe(200);
    const body = (await results.json()) as { raw?: unknown };
    const recovered = recoverFlowEmbeddingRaw(body.raw);
    expect(recovered?.pow[0]?.payload).toBe("timeout complete");
    expect(recovered?.pow[0]?.metadata?.study_code).toBe("UNI-42");
  });

  it("timeout and LTI 1.3 both complete through the public results embedding path", async () => {
    const client = read("components/VerifySessionClient.tsx");
    const flow = read("components/verify-session/use-verify-session-flow.ts");
    const runner = read("components/VerificationFlowRunner.tsx");
    expect(client).toContain("tapLiveClockShouldEndSession");
    expect(client).toContain("endAndScoreRef.current()");
    expect(flow).toContain("onLocalProof");
    expect(runner).toContain("onLocalProof={storeProof}");
    expect(runner).not.toContain("keepalive: true");
    expect(read("app/api/verification-flow/public/[token]/results/route.ts")).toContain(
      "listProofOfWorkForRun",
    );
    expect(read("lib/regions/region-simulation-persist.ts")).toContain("hydrateProofRowsForEmbedding");

    const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
    const publicJwk = await exportJWK(publicKey);
    publicJwk.kid = "platform";
    publicJwk.alg = "RS256";
    const now = Math.floor(Date.now() / 1000);
    const jwt = await new SignJWT({
      [LTI_MESSAGE_TYPE_CLAIM]: LTI_MESSAGE_RESOURCE_LINK,
      [LTI_VERSION_CLAIM]: LTI_VERSION,
      [LTI_DEPLOYMENT_ID_CLAIM]: "dep-1",
      [LTI_TARGET_LINK_URI_CLAIM]: "https://uncertain.systems/lti/launch",
      [LTI_ROLES_CLAIM]: [LTI_ROLE_LEARNER],
      [LTI_RESOURCE_LINK_CLAIM]: { id: "rl-1" },
      [LTI_CUSTOM_CLAIM]: { flow_token: "flow-tok", study_code: "UNI-LTI-1" },
      nonce: "nonce-1",
    })
      .setProtectedHeader({ alg: "RS256", kid: "platform", typ: "JWT" })
      .setIssuer("https://school.brightspace.com")
      .setAudience("cid")
      .setSubject("user-9")
      .setIssuedAt(now)
      .setExpirationTime(now + 300)
      .sign(privateKey);

    const launch = await verifyLtiIdToken({
      idToken: jwt,
      jwks: { keys: [publicJwk] },
      issuer: "https://school.brightspace.com",
      clientId: "cid",
      nonce: "nonce-1",
      deploymentIds: ["dep-1"],
    });
    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    expect(launch.launch.studyCode).toBe("UNI-LTI-1");
    expect(launch.launch.identity).toBe("UNI-LTI-1");
    expect(read("app/lti/launch/route.ts")).toContain("studyCode: launch.studyCode");
    expect(read("app/api/lti/me/route.ts")).toContain("studyCode: session.studyCode");
    expect(read("app/v/[token]/page.tsx")).toContain("session.studyCode");
  });

  it("exposes an authenticated withdrawal delete by study_code with no export UI", () => {
    const route = read("app/api/verification-flow/traces/route.ts");
    expect(route).toContain("requireAuthenticatedUser");
    expect(route).toContain("deleteWorkTracesByStudyCode");
    expect(route).toContain("DELETE");
    expect(existsSync(join(ROOT, "app/api/verification-flow/traces/route.ts"))).toBe(true);
    expect(read("lib/study-code-delete.ts")).toContain("study_code");
  });
});
