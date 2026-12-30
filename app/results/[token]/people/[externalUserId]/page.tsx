import { HostedPersonResultsPage } from "@/components/lti/hosted-results-pages";

export default async function SignedPersonResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string; externalUserId: string }>;
  searchParams?: Promise<{ version?: string }>;
}) {
  const { token, externalUserId } = await params;
  const query = searchParams ? await searchParams : {};
  return (
    <HostedPersonResultsPage
      token={token}
      externalUserId={externalUserId}
      door="signed"
      version={query.version}
    />
  );
}
