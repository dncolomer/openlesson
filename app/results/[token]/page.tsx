import { HostedGroupResultsPage } from "@/components/lti/hosted-results-pages";

export default async function SignedActivityResultsPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <HostedGroupResultsPage token={token} door="signed" />;
}
