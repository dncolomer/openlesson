import { createElement } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LaunchReturnButton, LaunchReturnProvider } from "@/components/launch/launch-return-button";
import { createSignedLaunch } from "@/lib/signed-launch/create";
import {
  launchReturnButtonLabel,
  launchReturnFromSession,
  launchReturnWithActivity,
  normalizePartnerReturnLabel,
  parseLtiPartnerReturn,
} from "@/lib/signed-launch/partner-return";
import { signedLaunchSessionFromClaims } from "@/lib/signed-launch/session";
import { signSignedLaunchToken } from "@/lib/signed-launch/token";
import { normalizePartnerReturnUrl } from "@/lib/pow-api/tap-link-config";

const ROOT = join(__dirname, "../..");

function read(path: string) {
  return readFileSync(join(ROOT, path), "utf8");
}

describe("partner launch return", () => {
  it("labels the button from an optional return_label", () => {
    expect(launchReturnButtonLabel("PROVEN")).toBe("Back to PROVEN");
    expect(launchReturnButtonLabel(null)).toBe("Back");
    expect(launchReturnButtonLabel("")).toBe("Back");
    expect(normalizePartnerReturnLabel("  PROVEN  ")).toBe("PROVEN");
    expect(normalizePartnerReturnLabel("<b>Nope</b>")).toBe("Nope");
    expect(normalizePartnerReturnLabel("x".repeat(80))?.length).toBe(40);
  });

  it("rejects javascript and non-http return URLs", () => {
    expect(normalizePartnerReturnUrl("javascript:alert(1)")).toBeNull();
    expect(normalizePartnerReturnUrl("data:text/html,hi")).toBeNull();
    expect(normalizePartnerReturnUrl("https://app.example/back")).toBe("https://app.example/back");
  });

  it("keeps return_url and return_label on the signed launch cookie", async () => {
    const minted = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "user",
      externalUserId: "u-1",
      displayName: "Jordan",
      externalContextId: "job-1",
      activityId: "act-1",
      returnUrl: "https://app.example/back",
      returnLabel: "PROVEN",
    });
    const session = signedLaunchSessionFromClaims(minted.claims, { flowToken: "pub" });
    expect(launchReturnFromSession(session)).toEqual({
      url: "https://app.example/back",
      label: "PROVEN",
    });
    expect(session.signedLaunch?.returnLabel).toBe("PROVEN");
  });

  it("accepts return_label on createSignedLaunch", async () => {
    const created = await createSignedLaunch({
      organizationId: "org-1",
      origin: "https://uncertain.systems",
      body: {
        role: "author",
        external_user_id: "author-1",
        external_context_id: "job-1",
        return_url: "https://recruit.example/activities",
        return_label: "PROVEN",
      },
    });
    expect(created.ok).toBe(true);
  });

  it("reads LTI launch_presentation.return_url without using deep_link_return_url", () => {
    expect(
      parseLtiPartnerReturn({
        launchPresentation: { return_url: "https://moodle.example/course" },
        custom: { return_label: "Moodle" },
      }),
    ).toEqual({ url: "https://moodle.example/course", label: "Moodle" });
    expect(
      parseLtiPartnerReturn({
        launchPresentation: { document_target: "iframe" },
        custom: {},
      }),
    ).toBeNull();
  });

  it("renders Back to a label and hides when there is no return_url", () => {
    const labeled = renderToStaticMarkup(
      createElement(
        LaunchReturnProvider,
        { returnUrl: "https://app.example/back", returnLabel: "PROVEN" },
        createElement(LaunchReturnButton, { mode: "leave" }),
      ),
    );
    expect(labeled).toContain("data-launch-return=");
    expect(labeled).toContain("Back to PROVEN");
    expect(labeled).not.toMatch(/openlesson/i);
    expect(labeled).not.toContain("\u2014");

    const hidden = renderToStaticMarkup(createElement(LaunchReturnButton, { mode: "leave" }));
    expect(hidden).toBe("");
  });

  it("appends activity_id and version for author Back after publish", () => {
    expect(
      launchReturnWithActivity({
        target: { url: "https://app.example/back", label: null },
        activityId: "act-9",
        version: 4,
      })?.url,
    ).toBe("https://app.example/back?activity_id=act-9&version=4");
  });

  it("leaves without completing: source uses top-window navigation and never posts activity.completed", () => {
    const helper = read("lib/signed-launch/partner-return.ts");
    expect(helper).toContain('window.open(href, "_top")');
    const button = read("components/launch/launch-return-button.tsx");
    expect(button).toContain("will not be marked complete");
    expect(button).not.toContain("activity.completed");
    expect(read("components/activity-editor/activity-editor.tsx")).toContain("LaunchReturnButton");
    expect(read("components/session-view/canvas-org-logo.tsx")).toContain("LaunchReturnButton");
    expect(read("components/lti/hosted-results-chrome.tsx")).toContain("LaunchReturnButton");
    expect(read("app/api/lti/me/route.ts")).toContain("returnLabel");
  });
});
