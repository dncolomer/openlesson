import { after } from "next/server";
import { createLtiAuthoredProtocol } from "@/lib/lti/deep-link-author";
import { catalogItemFromFields, type LtiDeepLinkCatalogItem } from "@/lib/lti/deep-link";
import { ensureProtocolAnswersModelSeed } from "@/lib/protocols/ensure-answers-model-seed";
import { organizationAdminUserId } from "@/lib/lti/store";

export type DeepLinkSelectResult =
  | { ok: true; item: LtiDeepLinkCatalogItem }
  | { ok: false; status: number; message: string };

export async function resolveDeepLinkSelection(
  body: Record<string, string>,
  organizationId: string,
): Promise<DeepLinkSelectResult> {
  let item = catalogItemFromFields(body);
  if (!item && String(body.type || "").trim() === "create_protocol") {
    const ownerUserId = await organizationAdminUserId(organizationId);
    if (!ownerUserId) return { ok: false, status: 400, message: "Organization has no owner" };
    const created = await createLtiAuthoredProtocol({
      ownerUserId,
      organizationId,
      title: String(body.name || "").trim(),
      problem: String(body.problem || "").trim(),
      note: String(body.note || "").trim(),
      commands: body.commands || undefined,
    });
    if (!created.ok) {
      const message =
        created.reason === "name_required"
          ? "Title is required"
          : created.reason === "challenge_required"
            ? "Problem is required"
            : "Could not create the problem";
      return { ok: false, status: 400, message };
    }
    item = {
      type: "protocol",
      id: created.flow.id,
      name: created.flow.name,
      publicToken: created.flow.publicToken,
    };
    const seedFlowId = created.flow.id;
    after(() => ensureProtocolAnswersModelSeed(seedFlowId));
  }
  if (!item) return { ok: false, status: 400, message: "Select a protocol or knowledge region" };
  return { ok: true, item };
}
