import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { DELETE as deleteProtocol, GET as getProtocol, PATCH as patchProtocol } from "../../protocols/[protocolId]/route";

export const runtime = "nodejs";
export const GET = aliasProtocolHandler(getProtocol);
export const PATCH = aliasProtocolHandler(patchProtocol);
export const DELETE = aliasProtocolHandler(deleteProtocol);
