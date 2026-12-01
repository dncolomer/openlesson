import { VerificationFlowRunner } from "@/components/VerificationFlowRunner";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import { parseProtocolLaunchIdentity } from "@/lib/protocols/verification-flow";

interface PageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function VerificationFlowPublicPage({ params, searchParams }: PageProps) {
  const { token } = await params;
  const query = await searchParams;
  const prepopulatedIdentity = parseProtocolLaunchIdentity(query);
  const lti = Array.isArray(query.lti) ? query.lti[0] === "1" : query.lti === "1";
  const session = lti ? await readLtiLaunchSession() : null;
  return (
    <VerificationFlowRunner
      token={token}
      prepopulatedIdentity={prepopulatedIdentity}
      lti={lti}
      ltiTheme={session?.theme ?? null}
    />
  );
}
