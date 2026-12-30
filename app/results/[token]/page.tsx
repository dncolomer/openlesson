import { HostedGroupResultsPage } from "@/components/lti/hosted-results-pages";

export default async function SignedActivityResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams?: Promise<{ version?: string }>;
}) {
  const { token } = await params;
  const query = searchParams ? await searchParams : {};
  return <HostedGroupResultsPage token={token} door="signed" version={query.version} />;
}
