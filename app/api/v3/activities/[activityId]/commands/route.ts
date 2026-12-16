import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { GET as getCommands } from "../../../protocols/[protocolId]/commands/route";

export const runtime = "nodejs";
export const GET = aliasProtocolHandler(getCommands);
