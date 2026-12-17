import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { GET as getPeople } from "../../../protocols/[protocolId]/people/route";

export const runtime = "nodejs";
export const GET = aliasProtocolHandler(getPeople);
