import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { DELETE as deleteLink } from "../../../../protocols/[protocolId]/links/[linkId]/route";

export const runtime = "nodejs";
export const DELETE = aliasProtocolHandler(deleteLink);
