import { notFound } from "next/navigation";
import { HostedResultsDemoChrome } from "@/components/demo/hosted-results-demo";
import { LtiActivityPersonResultsView } from "@/components/lti/lti-activity-results";
import {
  parseDemoResultsDoor,
  presentHostedResultsDemoPerson,
} from "@/lib/demo/hosted-results-demo";

export default async function HostedResultsDemoPersonPage({
  params,
}: {
  params: Promise<{ door: string; externalUserId: string }>;
}) {
  const { door: raw, externalUserId } = await params;
  if (raw !== "lti" && raw !== "signed") notFound();
  const door = parseDemoResultsDoor(raw);
  const model = presentHostedResultsDemoPerson(door, externalUserId);
  if (!model) notFound();
  return (
    <HostedResultsDemoChrome door={door} personId={model.externalUserId}>
      <LtiActivityPersonResultsView model={model} />
    </HostedResultsDemoChrome>
  );
}
