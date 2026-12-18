import { HostedResultsDemoChrome } from "@/components/demo/hosted-results-demo";
import { LtiActivityResultsView } from "@/components/lti/lti-activity-results";
import { presentHostedResultsDemoGroup } from "@/lib/demo/hosted-results-demo";

export default function HostedResultsDemoHomePage() {
  return (
    <HostedResultsDemoChrome door="signed">
      <LtiActivityResultsView model={presentHostedResultsDemoGroup("signed")} />
    </HostedResultsDemoChrome>
  );
}
