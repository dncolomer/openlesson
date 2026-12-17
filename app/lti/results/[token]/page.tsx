import { HostedGroupResultsPage } from "@/components/lti/hosted-results-pages";

export default async function LtiActivityResultsPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <HostedGroupResultsPage token={token} door="lti" />;
}
