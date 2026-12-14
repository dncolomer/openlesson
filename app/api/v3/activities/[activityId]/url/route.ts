import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { GET as getUrl } from "../../../protocols/[protocolId]/url/route";

export const runtime = "nodejs";
export const GET = aliasProtocolHandler(getUrl);
