import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { GET as getSimulation } from "../../../protocols/[protocolId]/simulation/route";

export const runtime = "nodejs";
export const GET = aliasProtocolHandler(getSimulation);
