import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { GET as getLinks, POST as postLinks } from "../../../protocols/[protocolId]/links/route";

export const runtime = "nodejs";
export const GET = aliasProtocolHandler(getLinks);
export const POST = aliasProtocolHandler(postLinks);
