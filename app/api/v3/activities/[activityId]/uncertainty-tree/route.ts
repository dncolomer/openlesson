import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { GET as getTree } from "../../../protocols/[protocolId]/uncertainty-tree/route";

export const runtime = "nodejs";
export const GET = aliasProtocolHandler(getTree);
