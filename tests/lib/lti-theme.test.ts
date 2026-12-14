import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { LtiDeepLinkForbidden, LtiDeepLinkPicker } from "@/components/lti/lti-deep-link-picker";
import { LtiDeepLinkIntro } from "@/components/lti/lti-deep-link-intro";
import {
  ltiThemeFromLaunchPresentation,
  parseLtiColorSchemeToken,
  resolveLtiLaunchTheme,
} from "@/lib/lti/theme";

describe("lti theme resolution", () => {
  it("reads light and dark tokens and ignores unsubstituted LMS variables", () => {
    expect(parseLtiColorSchemeToken("Light")).toBe("light");
    expect(parseLtiColorSchemeToken("DARK")).toBe("dark");
    expect(parseLtiColorSchemeToken("day")).toBe("light");
    expect(parseLtiColorSchemeToken("$THEME")).toBeNull();
    expect(parseLtiColorSchemeToken("boost")).toBeNull();
    expect(parseLtiColorSchemeToken("")).toBeNull();
  });

  it("prefers custom.theme over launch_presentation, and ignores document_target", () => {
    expect(
      resolveLtiLaunchTheme({
        custom: { theme: "light" },
        launchPresentation: { theme: "dark", document_target: "iframe" },
      }),
    ).toBe("light");
    expect(
      resolveLtiLaunchTheme({
        custom: { color_scheme: "dark" },
      }),
    ).toBe("dark");
    expect(
      resolveLtiLaunchTheme({
        custom: { dark_mode: "true" },
      }),
    ).toBe("dark");
    expect(
      resolveLtiLaunchTheme({
        custom: { dark_mode: "0" },
      }),
    ).toBe("light");
    expect(
      resolveLtiLaunchTheme({
        custom: {},
        launchPresentation: { theme: "light", document_target: "iframe" },
      }),
    ).toBe("light");
    expect(
      resolveLtiLaunchTheme({
        custom: {},
        launchPresentation: { document_target: "iframe", return_url: "https://lms.example/return" },
      }),
    ).toBeNull();
    expect(ltiThemeFromLaunchPresentation({ document_target: "window" })).toBeNull();
  });

  it("ignores the LMS theme and stamps hosted light or dark instead", () => {
    expect(resolveLtiLaunchTheme({ custom: {}, launchPresentation: null })).toBeNull();
    const html = renderToStaticMarkup(createElement(LtiThemeShell, {}, createElement("span", null, "body")));
    expect(html).toContain("data-lti-shell");
    expect(html).toContain("data-hosted-appearance-toggle");
    expect(html).toContain("data-hosted-appearance=");
    expect(html).toContain("data-lti-theme=");
    expect(
      renderToStaticMarkup(createElement(LtiThemeShell, { theme: "light" }, createElement("span", null, "body"))),
    ).toContain("data-lti-shell");
    expect(
      renderToStaticMarkup(createElement(LtiThemeShell, { theme: "light" }, createElement("span", null, "body"))),
    ).not.toContain('data-hosted-appearance="light"');
  });

  it("keeps LTI authoring copy free of banned product words", () => {
    const html =
      renderToStaticMarkup(createElement(LtiDeepLinkPicker)) +
      renderToStaticMarkup(createElement(LtiDeepLinkIntro)) +
      renderToStaticMarkup(createElement(LtiDeepLinkForbidden));
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|proctor|cheat)\b/i);
  });
});
