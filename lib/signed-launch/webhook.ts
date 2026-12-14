import { normalizeWebhookUrl } from "@/lib/pow-api/tap-link-config";
import { signedLaunchSignatureHeader } from "@/lib/signed-launch/token";

export const SIGNED_LAUNCH_SIGNATURE_HEADER = "x-uncertain-systems-signature";

export type SignedLaunchWebhookEvent =
  | "activity.saved"
  | "activity.completed";

export async function postSignedLaunchWebhook(input: {
  url: string | null | undefined;
  secret: string;
  event: SignedLaunchWebhookEvent;
  payload: Record<string, unknown>;
}): Promise<void> {
  const url = normalizeWebhookUrl(input.url);
  const secret = String(input.secret || "").trim();
  if (!url || !secret) return;
  const body = JSON.stringify({
    event: input.event,
    ...input.payload,
  });
  const signature = signedLaunchSignatureHeader(secret, body);
  try {
    await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        [SIGNED_LAUNCH_SIGNATURE_HEADER]: signature,
      },
      body,
    });
  } catch (error) {
    console.error(
      "[signed-launch] webhook failed",
      error instanceof Error ? error.message : error,
    );
  }
}
