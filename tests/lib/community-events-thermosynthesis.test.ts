import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ThesisDirectory } from "@/components/science/ThesisDirectory";
import { ThermosynthesisPage } from "@/components/community-events/ThermosynthesisPage";
import { AYCL_HACKATHONS, isExternalEventHref } from "@/lib/marketing/hackathons";
import { COMMUNITY_EVENTS_COPY, COMMUNITY_EVENTS_DIRECTORY } from "@/lib/marketing/projects";
import { THERMOSYNTHESIS } from "@/lib/marketing/thermosynthesis";

describe("Community Events — directory & Thermosynthesis page", () => {
  it("lists Thermosynthesis as an external site and Probabilistic Computing as an internal page", () => {
    expect(AYCL_HACKATHONS).toHaveLength(2);

    const thermo = AYCL_HACKATHONS.find((e) => e.id === "ground-state");
    expect(thermo).toBeDefined();
    expect(thermo?.title).toBe("Thermosynthesis");
    expect(thermo?.href).toBe(THERMOSYNTHESIS.siteUrl);
    expect(thermo?.href).toBe("https://thermopilled.eu");
    expect(isExternalEventHref(thermo!.href)).toBe(true);
    expect(thermo?.status).toBe("Upcoming");
    expect(thermo?.description).toContain("Thermo AI");

    const extropic = AYCL_HACKATHONS.find((e) => e.id === "pc-hackathon");
    expect(extropic).toBeDefined();
    expect(extropic?.title).toBe("Probabilistic Computing Hackathon");
    expect(extropic?.href).toBe("/community-events/probabilistic-computing");
    expect(isExternalEventHref(extropic!.href)).toBe(false);
    expect(extropic?.status).toBe("Past event");
    expect(extropic?.host).toContain("Extropic");
    expect(extropic?.description).toContain("Energy-Based Models, THRML");

    for (const event of AYCL_HACKATHONS) {
      expect(event.href).not.toBe("/community-events");
    }
  });

  it("opens the Thermosynthesis card and directory entry in a new tab, with space between cards", () => {
    const page = readFileSync(join(process.cwd(), "app/community-events/page.tsx"), "utf8");
    expect(page).toContain('target="_blank"');
    expect(page).toContain('rel="noopener noreferrer"');
    expect(page).toContain("isExternalEventHref");
    expect(page).toContain("gap-8");
    expect(page).toContain("sm:gap-10");
    // Keep the mirrored event page, but do not route the listing through it.
    expect(page).not.toContain("/community-events/ground-state");

    const thermo = COMMUNITY_EVENTS_DIRECTORY.find((link) => link.label === "Thermosynthesis");
    expect(thermo?.href).toBe("https://thermopilled.eu");

    const html = renderToStaticMarkup(
      createElement(ThesisDirectory, {
        links: COMMUNITY_EVENTS_DIRECTORY,
        marker: "community-events",
      }),
    );
    expect(html).toContain('href="https://thermopilled.eu"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('href="/community-events/probabilistic-computing"');
    expect(html).not.toContain('href="/community-events/ground-state"');
  });

  it("renders the exact Thermosynthesis event content from thermopilled.eu", () => {
    const html = renderToStaticMarkup(createElement(ThermosynthesisPage, { showPastEvents: true }));

    expect(html).toContain("Thermosynthesis");
    expect(html).toContain("Gray&#x27;s Inn, London / 26-28 February 2027");
    expect(html).toContain(
      "A global gathering for researchers and builders in Thermo AI: thermodynamic computing, energy-based models, and Active Inference.",
    );
    expect(html).toContain("Why Thermo AI?");
    expect(html).toContain("Day 1 / Friday 26 Feb");
    expect(html).toContain("Thermodynamic Computing School.");
    expect(html).toContain("Day 2 / Saturday 27 Feb");
    expect(html).toContain("Presentations + Coding Jam");
    expect(html).toContain("Day 3 / Sunday 28 Feb");
    expect(html).toContain("Socializing + Discussion");
    expect(html).toContain("Maxwell Ramstead");
    expect(html).toContain("Saturday 27 February, The Hall");
    expect(html).toContain("£4,000 of £15,000");
    expect(html).toContain("Self-funded by Uncertain Systems and Marvin Baumann");
    expect(html).toContain("8 South Square, London WC1R 5ET");
    expect(html).toContain("Nearest station: Chancery Lane");
    expect(html).toContain("https://www.graysinn.org.uk/");
    expect(html).toContain("Registration opens 1 November");
    expect(html).toContain("uncertainsystems@gmail.com");
    expect(html).toContain("https://thermopilled.eu");
    expect(html).toContain("/community-events/probabilistic-computing");
  });

  it("omits banned copy terms and openLesson branding from community events data and HTML", () => {
    const html = renderToStaticMarkup(createElement(ThermosynthesisPage, { showPastEvents: true }));
    const combined = `${JSON.stringify(AYCL_HACKATHONS)}\n${JSON.stringify(COMMUNITY_EVENTS_COPY)}\n${JSON.stringify(THERMOSYNTHESIS)}\n${html}`;
    expect(combined).not.toMatch(/\b(skill|scoring|profiling|landed)\b/i);
    expect(combined).not.toMatch(/openlesson/i);
  });
});
