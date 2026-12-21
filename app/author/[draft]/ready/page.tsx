import { ActivityReadyView } from "@/lib/activity-editor/ready-view";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ActivityReadyPage({
  params,
}: {
  params: Promise<{ draft: string }>;
}) {
  const { draft } = await params;
  return await ActivityReadyView({ draft });
}
