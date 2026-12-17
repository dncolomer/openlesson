import { HostedPersonResultsPage } from "@/components/lti/hosted-results-pages";

export default async function LtiPersonResultsPage({
  params,
}: {
  params: Promise<{ token: string; externalUserId: string }>;
}) {
  const { token, externalUserId } = await params;
  return <HostedPersonResultsPage token={token} externalUserId={externalUserId} door="lti" />;
}
