import type { NextRequest } from "next/server";

type ProtocolHandler = (
  req: NextRequest,
  context: {
    params: Promise<{ protocolId: string; linkId: string; externalUserId: string }>;
  },
) => Promise<Response>;

/** Activity routes are the same handlers as protocols. The folder param is activityId. */
export function aliasProtocolHandler(handler: ProtocolHandler) {
  return (
    req: NextRequest,
    context: { params: Promise<Record<string, string>> },
  ): Promise<Response> =>
    handler(req, {
      params: context.params.then((params) => ({
        protocolId: params.activityId || params.protocolId || "",
        linkId: params.linkId || "",
        externalUserId: params.externalUserId || "",
      })),
    });
}
