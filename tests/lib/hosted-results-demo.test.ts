import { createElement } from "react";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HostedResultsDemoChrome } from "@/components/demo/hosted-results-demo";
import {
  LtiActivityPersonResultsView,
  LtiActivityResultsView,
} from "@/components/lti/lti-activity-results";
import {
  demoResultsGroupPath,
  demoResultsPersonPath,
  presentHostedResultsDemoGroup,
  presentHostedResultsDemoPerson,
  PUBLIC_RESULTS_DEMO_PATH,
  RESULTS_DEMO_FEATURED_PERSON,
} from "@/lib/demo/hosted-results-demo";
import {
  orderedFamilyTypeCounts,
  presentThreeReadingsFromLti,
} from "@/lib/readings/three-readings";

const ROOT = join(__dirname, "../..");
const BANNED = /\b(scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

function shell(title: string, body: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<style>
  body{margin:0;background:#111113;color:#e4e4e7;font-family:ui-sans-serif,system-ui,sans-serif}
  [data-public-knowledge-region-shell]{min-height:100vh;background:#111113;color:#e4e4e7;
    --kr-bg:#111113;--kr-ink:#e4e4e7;--kr-ink-secondary:#a1a1aa;--kr-ink-muted:#71717a;
    --kr-border:rgba(255,255,255,.25);--kr-border-strong:rgba(255,255,255,.4);
    --kr-surface:#18181b;--kr-accent-fg:#111113;--kr-bar-track:rgba(255,255,255,.08);--kr-bar-fill:#60a5fa;
    --lti-subtle:#a1a1aa;--lti-muted:#a1a1aa}
  .kr-card,.console-copy{background:#18181b;padding:1.25rem;margin-top:1rem}
  a{color:#e4e4e7}
</style></head>
<body>${body}</body></html>`;
}

describe("hosted results demo", () => {
  it("exposes public demo routes without a launch cookie or production load", () => {
    expect(PUBLIC_RESULTS_DEMO_PATH).toBe("/demo/results");
    expect(demoResultsGroupPath("lti")).toBe("/demo/results/lti");
    expect(demoResultsGroupPath("signed")).toBe("/demo/results/signed");
    expect(demoResultsPersonPath("lti", "ada")).toBe("/demo/results/lti/people/ada");
    expect(demoResultsPersonPath("signed", "ada")).toBe("/demo/results/signed/people/ada");
    expect(read("app/demo/results/page.tsx")).toContain("presentHostedResultsDemoGroup");
    expect(read("app/demo/results/page.tsx")).toContain('door="signed"');
    expect(read("app/demo/results/page.tsx")).toContain('presentHostedResultsDemoGroup("signed")');
    expect(read("app/demo/results/page.tsx")).not.toContain("loadLtiActivityResults");
    expect(read("app/demo/results/[door]/page.tsx")).toContain('redirect(PUBLIC_DEMO_RESULTS_PATH)');
    expect(read("app/demo/results/[door]/people/[externalUserId]/page.tsx")).toContain(
      'redirect(demoResultsPersonPath("signed", externalUserId))',
    );
    expect(read("app/demo/results/[door]/page.tsx")).not.toContain("readLtiLaunchSession");
    expect(read("app/demo/results/[door]/people/[externalUserId]/page.tsx")).not.toContain(
      "readLtiLaunchSession",
    );
    expect(read("next.config.ts")).toContain('source: "/demo/results/lti"');
    expect(read("next.config.ts")).toContain('destination: "/demo/results"');
    expect(read("app/lti/results/[token]/page.tsx")).toContain('door="lti"');
    expect(read("app/results/[token]/page.tsx")).toContain('door="signed"');
    expect(read("proxy.ts")).toContain('"/demo/"');
    expect(read("app/demo/layout.tsx")).toContain("index: false");
  });

  it("fills class distributions and person runs with labelled demo data", () => {
    const group = presentHostedResultsDemoGroup("signed");
    expect(group.learners.length).toBeGreaterThanOrEqual(12);
    const readings = presentThreeReadingsFromLti(group);
    const solo = readings.classView.workDevelops.find((row) => row.id === "solo");
    expect((solo?.types.length ?? 0) > 1).toBe(true);
    expect(readings.classView.reference.storedDistanceCount).toBe(group.learners.length);
    const ai = readings.classView.aiUse.find((row) => row.id === "content");
    expect((ai?.types.length ?? 0) > 1).toBe(true);

    const person = presentHostedResultsDemoPerson("signed", RESULTS_DEMO_FEATURED_PERSON);
    expect(person?.runs.length).toBeGreaterThanOrEqual(3);
    expect(person?.runs.every((run) => run.person.distance.value != null)).toBe(true);
    const gio = presentHostedResultsDemoPerson("signed", "gio");
    const lee = presentHostedResultsDemoPerson("signed", "lee");
    expect(gio?.runs).toHaveLength(3);
    expect(lee?.runs).toHaveLength(3);
    expect(gio?.runs.map((run) => run.runId)).toEqual(["run-latest", "run-mid", "run-prior"]);
    expect(lee?.runs.map((run) => run.runId)).toEqual(["run-latest", "run-mid", "run-prior"]);
    expect(gio?.runs.every((run) => run.person.distance.value != null)).toBe(true);
    expect(lee?.runs.every((run) => run.person.distance.value != null)).toBe(true);
    const dok = readings.classView.skillsModel.families.find((row) => row.id === "dok");
    expect(dok).toBeTruthy();
    expect(orderedFamilyTypeCounts(dok!).find((row) => row.id === "recall")?.label).toBe("Recall");
    expect(orderedFamilyTypeCounts(dok!).map((row) => row.label)).not.toContain("Recall helper");

    const groupHtml = renderToStaticMarkup(
      createElement(
        HostedResultsDemoChrome,
        { door: "signed" },
        createElement(LtiActivityResultsView, { model: group }),
      ),
    );
    expect(groupHtml).toContain("Demo data");
    expect(groupHtml).toContain("data-readings-distance-histogram");
    expect(groupHtml).toContain("data-readings-family-chart");
    expect(groupHtml).toContain("data-three-readings-tablist");
    expect(groupHtml).toContain('data-three-readings-tab="reference"');
    expect(groupHtml).toContain('data-three-readings-tab="maturity"');
    expect(groupHtml).toContain('data-three-readings-tab="work"');
    expect(groupHtml).toContain('data-three-readings-tab="ai"');
    expect(groupHtml).toContain('role="tablist"');
    expect(groupHtml).toContain('role="tabpanel"');
    expect(groupHtml).toContain("data-hosted-results-demo-nav");
    expect(groupHtml).toContain("data-region-theme");
    expect(groupHtml).toContain("data-hosted-results-chrome");
    expect(groupHtml).toContain('data-hosted-results-view-link="Group"');
    expect(groupHtml).toContain('data-hosted-results-view-link="Person"');
    expect(groupHtml).not.toContain("data-hosted-results-activity-switch");
    expect(groupHtml).not.toContain("LTI group");
    expect(groupHtml).not.toContain("Non-LTI");
    expect(groupHtml).toContain("/demo/results/signed/people/ada");
    expect(groupHtml).not.toContain("data-hosted-results-people");
    expect(groupHtml).not.toContain("Everyone on this activity");
    expect(groupHtml).toContain("data-hosted-results-person-switch");
    expect(groupHtml).toContain("Very close");
    expect(groupHtml).toContain("data-bloom-taxonomy");
    expect(groupHtml).toContain("data-ai-use-groups");
    expect(groupHtml).not.toContain("data-three-readings-class-summary");
    expect(groupHtml).not.toContain("Engine:");
    expect(groupHtml).not.toContain("Labelled simulated group.");
    expect(groupHtml).not.toMatch(/openlesson/i);
    expect(groupHtml).not.toMatch(BANNED);
    expect(groupHtml).not.toContain("\u2014");

    const personHtml = renderToStaticMarkup(
      createElement(
        HostedResultsDemoChrome,
        { door: "signed", personId: "ada" },
        createElement(LtiActivityPersonResultsView, {
          model: presentHostedResultsDemoPerson("signed", "ada")!,
        }),
      ),
    );
    expect(personHtml).toContain("data-readings-distance-meter");
    expect(personHtml).toContain("data-readings-run-sparkline");
    expect(personHtml).toContain("data-readings-type-track");
    expect(personHtml.match(/data-person-run=/g)?.length).toBeGreaterThanOrEqual(3);
    expect(personHtml).toContain("/demo/results/signed");
    expect(personHtml).toContain("data-person-switcher");
    expect(personHtml).toContain('aria-haspopup="listbox"');
    expect(personHtml).toContain('role="listbox"');
    expect(personHtml).toContain('role="option"');
    expect(personHtml).toContain("data-person-switcher-trigger");
    expect(personHtml).toContain("data-person-avatar=\"ada\"");
    expect(personHtml).toContain("data-person-avatar=\"bev\"");
    expect(personHtml).not.toMatch(/\banonymous\b/i);
    expect(personHtml).not.toContain("Not yet");

    const dir = "/opt/cursor/artifacts";
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/demo-results-home.html`, shell("Demo home", groupHtml));
    writeFileSync(
      `${dir}/demo-results-signed-group.html`,
      shell("Demo signed group", groupHtml),
    );
    writeFileSync(
      `${dir}/demo-results-signed-person.html`,
      shell("Demo signed person", personHtml),
    );
    expect(existsSync(`${dir}/demo-results-signed-group.html`)).toBe(true);
  });
});
