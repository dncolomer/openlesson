import { notFound, redirect } from "next/navigation";
import { HostedResultsDemoChrome } from "@/components/demo/hosted-results-demo";
import { LtiActivityResultsView } from "@/components/lti/lti-activity-results";
import { PUBLIC_DEMO_RESULTS_PATH } from "@/lib/demo/demo-hub";
import {
  parseDemoResultsDoor,
  presentHostedResultsDemoGroup,
} from "@/lib/demo/hosted-results-demo";

export default async function HostedResultsDemoGroupPage({
  params,
}: {
  params: Promise<{ door: string }>;
}) {
  const { door: raw } = await params;
  if (raw === "lti") redirect(PUBLIC_DEMO_RESULTS_PATH);
  if (raw !== "signed") notFound();
  const door = parseDemoResultsDoor(raw);
  return (
    <HostedResultsDemoChrome door={door}>
      <LtiActivityResultsView model={presentHostedResultsDemoGroup(door)} />
    </HostedResultsDemoChrome>
  );
}
