import { createElement } from "react";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  LtiActivityPersonResultsView,
  LtiActivityResultsView,
} from "@/components/lti/lti-activity-results";
import { sampleLtiActivityResults } from "@/lib/lti/activity-results-fixture";
import { presentPersonReadings } from "@/lib/readings/three-readings";
import {
  hostedResultsGroupPath,
  hostedResultsPersonPath,
} from "@/lib/lti/session";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("hosted results doors", () => {
  it("keeps LTI and signed group and person routes as real pages", () => {
    expect(existsSync(join(ROOT, "app/lti/results/[token]/page.tsx"))).toBe(true);
    expect(existsSync(join(ROOT, "app/lti/results/[token]/people/[externalUserId]/page.tsx"))).toBe(
      true,
    );
    expect(existsSync(join(ROOT, "app/results/[token]/page.tsx"))).toBe(true);
    expect(existsSync(join(ROOT, "app/results/[token]/people/[externalUserId]/page.tsx"))).toBe(true);
    expect(read("app/lti/results/[token]/page.tsx")).toContain('door="lti"');
    expect(read("app/results/[token]/page.tsx")).toContain('door="signed"');
    expect(read("app/lti/results/[token]/people/[externalUserId]/page.tsx")).not.toContain(
      "redirect",
    );
    expect(read("app/results/[token]/people/[externalUserId]/page.tsx")).not.toContain("redirect");
    expect(read("next.config.ts")).not.toContain("/lti/results/:path*");
    expect(hostedResultsGroupPath("tok", "lti")).toBe("/lti/results/tok");
    expect(hostedResultsGroupPath("tok", "signed")).toBe("/results/tok");
    expect(hostedResultsPersonPath("tok", "ada", "lti")).toBe("/lti/results/tok/people/ada");
    expect(hostedResultsPersonPath("tok", "ada", "signed")).toBe("/results/tok/people/ada");
    expect(read("lib/lti/activity-results-load.ts")).not.toContain("knowledge_regions");
    expect(read("lib/signed-launch/consume.ts")).toContain("signedReviewerResultsPath");
  });

  it("keeps a Person switcher on the group page without listing everyone, and shows every run on the person page", () => {
    const group = sampleLtiActivityResults();
    const groupHtml = renderToStaticMarkup(createElement(LtiActivityResultsView, { model: group }));
    expect(groupHtml).not.toContain("data-hosted-results-people");
    expect(groupHtml).not.toContain("Everyone on this activity");
    expect(groupHtml).toContain("data-hosted-results-person-switch");
    expect(groupHtml).toContain("data-hosted-results-chrome");
    expect(groupHtml).toContain('data-hosted-results-door="lti"');
    expect(groupHtml).not.toContain("data-hosted-results-activity-switch");
    expect(groupHtml).toContain("data-readings-distance-histogram");
    expect(groupHtml).toContain("data-readings-family-chart");
    expect(groupHtml).toContain("/lti/results/sample-token/people/ada");
    expect(groupHtml).not.toContain("data-three-readings-open-person");

    const personModel = {
      protocolName: group.protocolName,
      previewHref: group.previewHref,
      publicToken: "sample-token",
      resultsBasePath: "/lti/results/sample-token",
      door: "lti" as const,
      externalUserId: "ada",
      identity: "lti:https://school.example:ada",
      displayName: "Ada Lovelace",
      people: group.learners.map((row) => ({ id: row.lmsUserId, displayName: row.displayName })),
      runs: [
        {
          runId: "run-new",
          embeddingId: "emb-new",
          createdAt: "2026-12-01T14:00:00.000Z",
          origin: "human" as const,
          person: presentPersonReadings({
            id: "emb-new",
            displayName: "Ada Lovelace",
            origin: "human",
            lastActivityAt: "2026-12-01T14:00:00.000Z",
            sessionCount: 1,
            distanceResult: group.learners[0]?.distanceResult,
          }),
        },
        {
          runId: "run-old",
          embeddingId: "emb-old",
          createdAt: "2026-11-30T18:04:00.000Z",
          origin: "human" as const,
          person: presentPersonReadings({
            id: "emb-old",
            displayName: "Ada Lovelace",
            origin: "human",
            lastActivityAt: "2026-11-30T18:04:00.000Z",
            sessionCount: 1,
            distanceResult: group.learners[0]?.distanceResult,
          }),
        },
      ],
    };
    const personHtml = renderToStaticMarkup(
      createElement(LtiActivityPersonResultsView, { model: personModel }),
    );
    expect(personHtml).toContain("data-hosted-person-results");
    expect(personHtml).toContain("data-person-run");
    expect(personHtml).toContain("Ada Lovelace");
    expect(personHtml).toContain("Reference");
    expect(personHtml).toContain("Skills");
    expect(personHtml).toContain("AI use");
    expect(personHtml).toContain("/lti/results/sample-token");
    expect(personHtml).toContain("data-person-switcher");
    expect(personHtml).toContain('aria-haspopup="listbox"');
    expect(personHtml).toContain('role="listbox"');
    expect(personHtml).toContain("data-person-avatar=\"ada\"");
    expect(personHtml).toContain("/lti/results/sample-token/people/bev");
    expect(personHtml.match(/data-person-run=/g)?.length).toBe(2);

    const signedGroup = {
      ...group,
      resultsBasePath: "/results/sample-token",
      door: "signed" as const,
      orgActivities: [
        { token: "sample-token", name: "Limits and continuity" },
        { token: "bayes-token", name: "Bayes update" },
      ],
    };
    const signedGroupHtml = renderToStaticMarkup(
      createElement(LtiActivityResultsView, { model: signedGroup }),
    );
    expect(signedGroupHtml).toContain("data-hosted-results-activity-switch");
    expect(signedGroupHtml).toContain("Bayes update");
    expect(signedGroupHtml).toContain('data-hosted-results-door="signed"');
    expect(read("lib/lti/activity-results-load.ts")).toContain("presentHostedOrgActivities");
    expect(read("lib/lti/activity-results-load.ts")).toContain("listVerificationFlowsForDashboard");
    const shell = (title: string, body: string, door: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<style>
  body{margin:0;background:#111113;color:#e4e4e7;font-family:ui-sans-serif,system-ui,sans-serif}
  [data-lti-shell]{min-height:100vh;background:#111113;color:#e4e4e7;
    --lti-bg:#111113;--lti-fg:#e4e4e7;--lti-muted:#a1a1aa;--lti-subtle:#a1a1aa;
    --kr-ink:#e4e4e7;--kr-ink-secondary:#a1a1aa;--kr-ink-muted:#71717a;--kr-border:rgba(255,255,255,.25);
    --lti-btn-bg:#fff;--lti-btn-fg:#000}
  .kr-card,.console-copy{background:#18181b;padding:1.25rem;margin-top:1rem}
  a{color:#e4e4e7}
</style></head>
<body><div data-lti-shell="" data-hosted-door="${door}">${body}</div></body></html>`;
    const dir = "/opt/cursor/artifacts";
    try {
      mkdirSync(dir, { recursive: true });
    } catch {
      return;
    }
    const signedPersonHtml = renderToStaticMarkup(
      createElement(LtiActivityPersonResultsView, {
        model: { ...personModel, resultsBasePath: "/results/sample-token", door: "signed" },
      }),
    );
    writeFileSync(`${dir}/hosted-lti-group.html`, shell("LTI group results", groupHtml, "lti"));
    writeFileSync(`${dir}/hosted-lti-person.html`, shell("LTI person results", personHtml, "lti"));
    writeFileSync(`${dir}/hosted-signed-group.html`, shell("Signed group results", signedGroupHtml, "signed"));
    writeFileSync(`${dir}/hosted-signed-person.html`, shell("Signed person results", signedPersonHtml, "signed"));
  });
});

