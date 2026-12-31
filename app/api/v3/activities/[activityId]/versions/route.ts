import { aliasProtocolHandler } from "@/lib/api/activity-alias";
import { GET as getVersions } from "../../../protocols/[protocolId]/versions/route";

export const runtime = "nodejs";
export const GET = aliasProtocolHandler(getVersions);
