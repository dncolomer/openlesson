/** Shared community-events catalog. */
import { THERMOSYNTHESIS } from "@/lib/marketing/thermosynthesis";

export const AYCL_HACKATHONS = [
  {
    id: "ground-state",
    title: "Thermosynthesis",
    kind: "3 Day Event",
    host: "Uncertain Systems & Marvin Baumann",
    date: "26-28 February 2027",
    location: "Gray's Inn, London",
    status: "Upcoming" as const,
    description:
      "A global gathering for researchers and builders in Thermo AI: thermodynamic computing, energy-based models, and Active Inference.",
    href: THERMOSYNTHESIS.siteUrl,
    image: "/community-events/thermosynthesis/hero-thermal.webp",
  },
  {
    id: "pc-hackathon",
    title: "Probabilistic Computing Hackathon",
    kind: "Hackathon",
    host: "ETH Zurich · Extropic",
    date: "June 10, 2026",
    location: "Zurich, Switzerland",
    status: "Past event" as const,
    description:
      "A hands-on day on probabilistic and thermodynamic computing — Energy-Based Models, THRML, lectures, team builds, and demos. Winners and lifetime packages coming soon.",
    href: "/community-events/probabilistic-computing",
    image:
      "https://cdn.sanity.io/images/otrk6k1t/production/7ef4d9c0fcf06719cb7ddd7ebdb20b02a2355793-1736x1284.webp?auto=format&fit=max&q=75&w=868",
  },
] as const;

export function isExternalEventHref(href: string): boolean {
  return href.startsWith("http://") || href.startsWith("https://");
}
