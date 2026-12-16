import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { GET as getReadings } from "../../../protocols/[protocolId]/readings/route";

export const runtime = "nodejs";
export const GET = aliasProtocolHandler(getReadings);
