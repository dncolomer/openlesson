import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { POST as postPrepare } from "../../../protocols/[protocolId]/prepare-problem/route";

export const runtime = "nodejs";
export const maxDuration = 300;
export const POST = aliasProtocolHandler(postPrepare);
