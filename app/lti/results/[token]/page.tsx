import { HostedGroupResultsPage } from "@/components/lti/hosted-results-pages";

export default async function LtiActivityResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams?: Promise<{ version?: string }>;
}) {
  const { token } = await params;
  const query = searchParams ? await searchParams : {};
  return <HostedGroupResultsPage token={token} door="lti" version={query.version} />;
}
