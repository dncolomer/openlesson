/**
 * Exercises REST upload error mapping for Proof-of-Work uploads.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  mapUploadWorkspaceProofOfWorkError,
  UsageLimitReachedError,
} from "@/lib/pow-api/upload-proof-of-work";
import { assertCanSubmitProofOfWork } from "@/lib/usage-enforcement";

const ROOT = join(__dirname, "../..");

describe("upload PoW usage-limit → 402 mapping (REST catch path)", () => {
  it("workspace-level dump is gone; mapper stays on the live helper", () => {
    expect(
      existsSync(join(ROOT, "app/api/v3/pow/workspaces/[id]/proof-of-work/route.ts")),
    ).toBe(false);
    expect(
      existsSync(
        join(ROOT, "app/api/v3/pow/workspaces/[id]/sessions/[sessionId]/proof-of-work/route.ts"),
      ),
    ).toBe(false);
    const helper = readFileSync(
      join(ROOT, "lib/pow-api/upload-proof-of-work.ts"),
      "utf8",
    );
    expect(helper).toMatch(/export function mapUploadWorkspaceProofOfWorkError/);
    expect(helper).not.toMatch(/message\.includes\("monthly"\)/);
  });

  it("maps UsageLimitReachedError to 402 usage_limit_reached", () => {
    const reason = "Profile not found";
    const mapped = mapUploadWorkspaceProofOfWorkError(new UsageLimitReachedError(reason));
    expect(mapped).toEqual({
      status: 402,
      code: "usage_limit_reached",
      message: reason,
    });
  });

  it("maps PowCatalogInvalidError to 422 pow_catalog_invalid", async () => {
    const { PowCatalogInvalidError } = await import("@/lib/pow-catalog");
    const mapped = mapUploadWorkspaceProofOfWorkError(
      new PowCatalogInvalidError([{ path: "proof_of_work", message: "nope" }]),
    );
    expect(mapped.status).toBe(422);
    expect(mapped.code).toBe("pow_catalog_invalid");
  });

  it("does not map ordinary validation errors to 402", () => {
    const mapped = mapUploadWorkspaceProofOfWorkError(
      new Error("type must be one of: tool"),
    );
    expect(mapped).toEqual({
      status: 400,
      code: "validation_error",
      message: "type must be one of: tool",
    });
  });

  it("assertCanSubmitProofOfWork is exported for the upload path", () => {
    expect(typeof assertCanSubmitProofOfWork).toBe("function");
  });
});
