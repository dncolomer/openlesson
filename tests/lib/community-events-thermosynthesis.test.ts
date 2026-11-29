import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ThermosynthesisPage } from "@/components/community-events/ThermosynthesisPage";
import { AYCL_HACKATHONS } from "@/lib/marketing/hackathons";
import { COMMUNITY_EVENTS_COPY } from "@/lib/marketing/projects";
import { THERMOSYNTHESIS } from "@/lib/marketing/thermosynthesis";

describe("Community Events — directory & Thermosynthesis page", () => {
  it("lists both Thermosynthesis and Probabilistic Computing (Extropic) linking to their own pages", () => {
    expect(AYCL_HACKATHONS).toHaveLength(2);

    const thermo = AYCL_HACKATHONS.find((e) => e.id === "ground-state");
    expect(thermo).toBeDefined();
    expect(thermo?.title).toBe("Thermosynthesis");
    expect(thermo?.href).toBe("/community-events/ground-state");
    expect(thermo?.status).toBe("Upcoming");
    expect(thermo?.description).toContain("Thermo AI");

    const extropic = AYCL_HACKATHONS.find((e) => e.id === "pc-hackathon");
    expect(extropic).toBeDefined();
    expect(extropic?.title).toBe("Probabilistic Computing Hackathon");
    expect(extropic?.href).toBe("/community-events/probabilistic-computing");
    expect(extropic?.status).toBe("Past event");
    expect(extropic?.host).toContain("Extropic");
    expect(extropic?.description).toContain("Energy-Based Models, THRML");

    for (const event of AYCL_HACKATHONS) {
      expect(event.href).not.toBe("/community-events");
    }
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
