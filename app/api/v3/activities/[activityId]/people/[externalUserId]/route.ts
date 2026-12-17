import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { GET as getPerson } from "../../../../protocols/[protocolId]/people/[externalUserId]/route";

export const runtime = "nodejs";
export const GET = aliasProtocolHandler(getPerson);
