import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { POST as postBoard } from "../../../protocols/[protocolId]/prepare-board/route";

export const runtime = "nodejs";
export const POST = aliasProtocolHandler(postBoard);
