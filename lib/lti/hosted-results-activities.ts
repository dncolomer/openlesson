import { isFlowArchived } from "@/lib/flow-archive";
import { protocolInLaunchOrganization } from "@/lib/lti/resource-link";
import type { HostedResultsDoor } from "@/lib/lti/session";

export type HostedResultsActivityOption = {
  token: string;
  name: string;
};

function text(value: unknown): string {
  return String(value || "").trim();
}

export function presentHostedOrgActivities(input: {
  door: HostedResultsDoor;
  current: { token: string; name: string };
  flows: ReadonlyArray<{
    publicToken?: string | null;
    name?: string | null;
    ownerUserId?: string | null;
    organizationId?: string | null;
    archivedAt?: string | null;
  }>;
  organizationId: string;
  memberIds: readonly string[];
}): HostedResultsActivityOption[] {
  if (input.door !== "signed") return [];
  const seen = new Set<string>();
  const options: HostedResultsActivityOption[] = [];

  function add(token: string, name: string) {
    const nextToken = text(token);
    if (!nextToken || seen.has(nextToken)) return;
    seen.add(nextToken);
    options.push({
      token: nextToken,
      name: text(name) || "Group activity",
    });
  }

  add(input.current.token, input.current.name);
  for (const flow of input.flows) {
    if (isFlowArchived(flow)) continue;
    if (
      !protocolInLaunchOrganization(flow, {
        organizationId: input.organizationId,
        memberIds: input.memberIds,
      })
    ) {
      continue;
    }
    add(flow.publicToken || "", flow.name || "");
  }

  options.sort((a, b) => a.name.localeCompare(b.name) || a.token.localeCompare(b.token));
  return options;
}
