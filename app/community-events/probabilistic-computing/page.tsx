import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ExternalLink, MapPin, Trophy, Users } from "lucide-react";
import { MarketingPageShell } from "@/components/marketing/MarketingChrome";
import {
  MARKETING_HERO_PRIMARY_CTA_CLASS,
  MARKETING_HERO_SECONDARY_CTA_CLASS,
  MarketingDirectoryHero,
} from "@/components/marketing/MarketingDirectoryHero";
import { PROBABILISTIC_COMPUTING_DIRECTORY } from "@/lib/marketing/projects";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const standardSocial = standardShareSocialMetadata({
  url: "https://uncertain.systems/community-events/probabilistic-computing",
});

export const metadata: Metadata = {
  title: "Probabilistic Computing Hackathon · ETH Zurich",
  description:
    "Past event: a 1-day hackathon at ETH Zurich on probabilistic and thermodynamic computing — Energy-Based Models, THRML, lectures, team builds, and demos. Hosted with Extropic and EFCL.",
  alternates: {
    canonical: "https://uncertain.systems/community-events/probabilistic-computing",
  },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

const LEARNING_PLAN_HREF =
  "/p/62479ef7-c142-407a-995f-a5bba429a20b/probabilistic-computing-and-extropic-ai-approach";

const PREP_IMAGE =
  "https://cdn.sanity.io/images/otrk6k1t/production/7ef4d9c0fcf06719cb7ddd7ebdb20b02a2355793-1736x1284.webp?auto=format&fit=max&q=75&w=868";

const AGENDA = [
  {
    time: "12:30",
    title: "Lecture",
    body: "Intro to probabilistic computing — theory and practice.",
  },
  {
    time: "14:00",
    title: "Extropic CEO Guillaume Verdon",
    body: "Session with Extropic’s CEO.",
  },
  {
    time: "14:30",
    title: "Hackathon",
    body: "Teams of 1 to 4 build projects with organizer and mentor support.",
  },
  {
    time: "18:30",
    title: "Dinner break",
    body: "Food, reset, and final project preparation.",
  },
  {
    time: "19:00",
    title: "Demos",
    body: "Short demos from each team followed by judging.",
  },
  {
    time: "19:30",
    title: "Announce winners",
    body: "Prize announcements, closing remarks, and next steps for the community.",
  },
] as const;

const WINNING_PROJECTS = [
  {
    place: "1st",
    prize: "$1,500",
    title: "Winning project — placeholder",
    team: "Team name TBD",
    description:
      "Short write-up of the winning build will go here: problem, approach, and what made it stand out.",
  },
  {
    place: "2nd",
    prize: "$1,000",
    title: "Runner-up project — placeholder",
    team: "Team name TBD",
    description:
      "Placeholder for the second-place project. Link to demos, repos, and write-ups once published.",
  },
  {
    place: "3rd",
    prize: "$500",
    title: "Third-place project — placeholder",
    team: "Team name TBD",
    description:
      "Placeholder for the third-place project. Lifetime access packages below will unpack the ideas behind the winners.",
  },
] as const;

const LIFETIME_PACKAGES = [
  {
    id: "winner-1",
    badge: "1st place · Coming soon",
    title: "Lifetime access: winning project deep-dive",
    description:
      "A curated learning environment built around the 1st-place project — concepts, practice paths, and the stack the team used. Pay once, fork yours for life.",
  },
  {
    id: "winner-2",
    badge: "2nd place · Coming soon",
    title: "Lifetime access: runner-up project deep-dive",
    description:
      "Placeholder package so you can study the 2nd-place approach end-to-end — theory, implementation notes, and follow-on experiments.",
  },
  {
    id: "winner-3",
    badge: "3rd place · Coming soon",
    title: "Lifetime access: third-place project deep-dive",
    description:
      "Placeholder package for the 3rd-place project. Will ship as an editorially curated workspace once the materials are ready.",
  },
] as const;

const SPONSORS = [
  {
    name: "Extropic",
    role: "Technology, content, prizes, and logistics",
    href: "https://extropic.ai/",
  },
  {
    name: "ETH Zurich + EFCL",
    role: "Venue and local community partner",
    href: "https://efcl.ethz.ch/",
  },
  {
    name: "Uncertain Systems",
    role: "Education sponsor · All-You-Can-Learn",
    href: "https://uncertain.systems",
  },
] as const;

const META = [
  { label: "Date", value: "June 10, 2026" },
  { label: "Start", value: "12:30 CEST" },
  { label: "Location", value: "Andreasstrasse 5, Zurich · Room S15" },
  { label: "Capacity", value: "Under 80 participants" },
] as const;

export default function ProbabilisticComputingHackathonPage() {
  return (
    <MarketingPageShell>
      <nav
        aria-label="Breadcrumb"
        className={`${MARKETING_SHELL} pt-6 font-mono text-xs uppercase tracking-[0.12em] text-[#6c717c]`}
      >
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="transition hover:text-[#1b4fd8]">
              Home
            </Link>
          </li>
          <li>/</li>
          <li>
            <Link href="/community-events" className="transition hover:text-[#1b4fd8]">
              Community Events
            </Link>
          </li>
          <li>/</li>
          <li className="text-[#111317]">Probabilistic Computing</li>
        </ol>
      </nav>

      <MarketingDirectoryHero
        eyebrows={["Past event", "Registration closed"]}
        title="Probabilistic Computing Hackathon"
        directoryEyebrow="ON THIS PAGE"
        directoryTitle="The day at ETH Zurich."
        directoryLead="ETH Zurich · 1-day hackathon"
        links={PROBABILISTIC_COMPUTING_DIRECTORY}
        marker="probabilistic-computing"
        actions={
          <>
            <a href="#winners" className={MARKETING_HERO_PRIMARY_CTA_CLASS}>
              <Trophy size={15} />
              View winners
            </a>
            <a href="#lifetime" className={MARKETING_HERO_SECONDARY_CTA_CLASS}>
              Lifetime access packages
              <ArrowRight size={14} />
            </a>
            <Link href="/community-events" className={MARKETING_HERO_SECONDARY_CTA_CLASS}>
              All community events
            </Link>
          </>
        }
      >
        <p>Build with probabilistic and thermodynamic computing.</p>
        <p>
          A hands-on day for learning Energy-Based Models, the THRML framework, and emerging
          computing paradigms designed for the next generation of AI systems — theory, guided
          practice, and a team-based hackathon.
        </p>
      </MarketingDirectoryHero>

      <section className={`${MARKETING_SHELL} pt-2`}>
        <div className="arch-plate overflow-hidden">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4">
            {META.map((item, index) => (
              <div
                key={item.label}
                className={`px-6 py-4 ${
                  index > 0 ? "border-t border-[#111317]/14 sm:border-t-0 sm:border-l" : ""
                } ${index >= 2 ? "sm:border-t lg:border-t-0" : ""}`}
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6c717c]">
                  {item.label}
                </p>
                <p className="mt-1.5 text-sm font-medium leading-snug text-[#111317]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={`${MARKETING_SHELL} pt-6`}>
        <div className="arch-plate overflow-hidden">
          <div className="grid lg:grid-cols-12">
            <section id="about" className="p-6 sm:p-8 lg:col-span-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
                01 · ABOUT
              </p>
              <h2 className="mt-3 text-2xl font-medium tracking-[-0.025em] text-[#111317] sm:text-3xl">
                Educational deep-dive plus real hackathon.
              </h2>
              <p className="mt-4 text-sm leading-[1.68] text-[#4a4e57] sm:text-base">
                The event introduced probabilistic computing chips, Energy-Based Models, and THRML
                through theory, guided practice, and a team-based build day.
              </p>
              <div className="mt-6 grid gap-6 border-t border-[#111317]/14 pt-6 sm:grid-cols-2">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6c717c]">
                    Core topics
                  </p>
                  <ul className="mt-3 space-y-2 text-sm text-[#111317]">
                    <li>Probabilistic and thermodynamic computing</li>
                    <li>Energy-Based Models</li>
                    <li>THRML framework</li>
                  </ul>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6c717c]">
                    Audience
                  </p>
                  <ul className="mt-3 space-y-2 text-sm text-[#111317]">
                    <li>ETH students and researchers</li>
                    <li>Industry professionals</li>
                    <li>Teams of 1 to 4 participants</li>
                  </ul>
                </div>
              </div>
            </section>
            <section
              id="agenda"
              className="border-t border-[#111317]/14 p-6 sm:p-8 lg:col-span-6 lg:border-t-0 lg:border-l"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
                02 · AGENDA
              </p>
              <h2 className="mt-3 text-2xl font-medium tracking-[-0.025em] text-[#111317] sm:text-3xl">
                Started at 12:30.
              </h2>
              <p className="mt-2 font-mono text-xs text-[#6c717c]">All times CEST, Zurich.</p>
              <ol className="mt-5 divide-y divide-[#111317]/12 border-t border-[#111317]/12">
                {AGENDA.map((item) => (
                  <li key={item.time} className="py-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1b4fd8]">
                      {item.time}
                    </p>
                    <h3 className="mt-1 text-base font-medium text-[#111317]">{item.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#4a4e57]">{item.body}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </section>

      <section id="winners" className={`${MARKETING_SHELL} pt-6`}>
        <div className="arch-plate overflow-hidden">
          <div className="border-b border-[#111317]/14 p-6 sm:p-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
              03 · RESULTS
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-[-0.025em] text-[#111317] sm:text-3xl">
              Winning projects
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4a4e57]">
              $3,000 prize pool — 1st $1,500 · 2nd $1,000 · 3rd $500. Project write-ups and demos
              will be filled in here; placeholders for now.
            </p>
          </div>
          <div className="grid divide-y divide-[#111317]/14 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {WINNING_PROJECTS.map((project) => (
              <article key={project.place} className="flex flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#1b4fd8]">
                    {project.place} place
                  </span>
                  <span className="font-mono text-sm font-medium text-[#111317]">
                    {project.prize}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-medium text-[#111317]">{project.title}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6c717c]">
                  <Users size={12} />
                  {project.team}
                </p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-[#4a4e57]">
                  {project.description}
                </p>
                <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6c717c]">
                  Demo / repo · Coming soon
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="lifetime" className={`${MARKETING_SHELL} pt-6`}>
        <div className="arch-plate overflow-hidden">
          <div className="border-b border-[#111317]/14 p-6 sm:p-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
              04 · STUDY
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-[-0.025em] text-[#111317] sm:text-3xl">
              Lifetime access packages
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4a4e57]">
              We will ship All-You-Can-Learn packages built around the winning projects — so anyone
              can understand how they worked, not just watch a demo. Placeholders until the packages
              are live.
            </p>
          </div>
          <div className="grid divide-y divide-[#111317]/14 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {LIFETIME_PACKAGES.map((pkg) => (
              <article key={pkg.id} className="flex flex-col p-6">
                <span className="w-fit border border-[#1b4fd8]/25 bg-[#1b4fd8]/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#1b4fd8]">
                  {pkg.badge}
                </span>
                <h3 className="mt-4 text-base font-medium leading-snug text-[#111317]">
                  {pkg.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4a4e57]">
                  {pkg.description}
                </p>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#111317]/12 pt-4">
                  <div>
                    <p className="text-sm font-medium text-[#111317]">Price TBD</p>
                    <p className="text-xs text-[#6c717c]">One-time · Fork yours for life</p>
                  </div>
                  <span className="border border-[#111317]/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6c717c]">
                    Not yet available
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${MARKETING_SHELL} pt-6`}>
        <div className="arch-plate overflow-hidden">
          <div className="grid lg:grid-cols-12">
            <div className="relative min-h-[16rem] bg-[#ece9e1] sm:min-h-[20rem] lg:col-span-6 lg:min-h-[24rem]">
              <Image
                src={PREP_IMAGE}
                alt=""
                fill
                unoptimized
                className="object-cover object-center"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <div className="flex flex-col justify-center border-t border-[#111317]/14 p-6 sm:p-8 lg:col-span-6 lg:border-t-0 lg:border-l">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6c717c]">
                Optional preparation
              </p>
              <h2 className="mt-3 text-xl font-medium tracking-[-0.02em] text-[#111317] sm:text-2xl">
                Probabilistic Computing and Extropic AI approach
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4a4e57]">
                The event learning map is no longer here. If you are coming from this course,
                contact daniel@uncertain.systems.
              </p>
              <Link
                href={LEARNING_PLAN_HREF}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#111317] underline decoration-[#111317]/30 underline-offset-4 transition hover:text-[#1b4fd8]"
              >
                Contact about this plan
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className={`${MARKETING_SHELL} pt-6`}>
        <div className="arch-plate overflow-hidden">
          <div className="grid lg:grid-cols-2">
            <div className="p-6 sm:p-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6c717c]">
                Technology context
              </p>
              <h2 className="mt-3 text-xl font-medium text-[#111317]">About Extropic</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4a4e57]">
                Extropic is building energy-efficient computers for the AI-powered future by
                rethinking computing from physics fundamentals.
              </p>
              <div className="mt-5 space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#111317]">Core focus</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#4a4e57]">
                    Thermodynamic and probabilistic computing for generative AI and probabilistic
                    workloads, targeting orders-of-magnitude lower power for inference and
                    generation.
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#111317]">Key technology</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#4a4e57]">
                    Thermodynamic Sampling Units, the XTR-0 / X0 platform, and THRML — an
                    open-source Python library for thermodynamic algorithms and TSU simulation.
                  </p>
                </div>
              </div>
              <a
                href="https://extropic.ai/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs text-[#111317] underline decoration-[#111317]/30 underline-offset-4 transition hover:text-[#1b4fd8]"
              >
                extropic.ai
                <ExternalLink size={13} />
              </a>
            </div>
            <div className="border-t border-[#111317]/14 p-6 sm:p-8 lg:border-t-0 lg:border-l">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6c717c]">
                Education context
              </p>
              <h2 className="mt-3 text-xl font-medium text-[#111317]">About Uncertain Systems</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4a4e57]">
                Uncertain Systems accelerates technical education around emerging computing paradigms
                — clear lessons, hands-on projects, and public learning infrastructure.
              </p>
              <div className="mt-5 space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#111317]">Education accelerationism</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#4a4e57]">
                    Shorten the path from frontier research to practical understanding for students,
                    researchers, and builders.
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#111317]">Why it matters</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#4a4e57]">
                    Probabilistic and thermodynamic computing will need a new generation of
                    practitioners. We turn complex ideas into learnable, buildable material.
                  </p>
                </div>
              </div>
              <Link
                href="/pricing"
                className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs text-[#111317] underline decoration-[#111317]/30 underline-offset-4 transition hover:text-[#1b4fd8]"
              >
                Pricing
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className={`${MARKETING_SHELL} py-6 pb-16 sm:pb-20`}>
        <div className="arch-plate overflow-hidden">
          <div className="p-6 sm:p-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
              05 · SPONSORS AND PARTNERS
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-[-0.025em] text-[#111317]">
              Supported by
            </h2>
          </div>
          <div className="grid divide-y divide-[#111317]/14 border-t border-[#111317]/14 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {SPONSORS.map((sponsor) => (
              <a
                key={sponsor.name}
                href={sponsor.href}
                target="_blank"
                rel="noopener noreferrer"
                className="p-6 transition hover:bg-[#ece9e1]/50"
              >
                <p className="font-medium text-[#111317]">{sponsor.name}</p>
                <p className="mt-2 text-sm leading-relaxed text-[#4a4e57]">{sponsor.role}</p>
              </a>
            ))}
          </div>
          <div className="flex flex-col gap-6 border-t border-[#111317]/14 bg-[#f5f3ee]/70 p-6 sm:flex-row sm:items-start sm:justify-between sm:p-8">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6c717c]">
                Registration
              </p>
              <h2 className="mt-2 text-xl font-medium text-[#111317] sm:text-2xl">
                This event is closed.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#4a4e57]">
                The Probabilistic Computing Hackathon at ETH Zurich has concluded. Follow winning
                projects and lifetime packages above, or get in touch about hosting a future event.
              </p>
              <p className="mt-4 flex items-start gap-2 text-sm text-[#4a4e57]">
                <MapPin size={14} className="mt-0.5 shrink-0 text-[#6c717c]" />
                Andreasstrasse 5, 8050 Zurich, Switzerland — Room S15
              </p>
            </div>
            <div className="shrink-0 space-y-3">
              <a
                href="mailto:uncertainsystems@gmail.com"
                className={MARKETING_HERO_PRIMARY_CTA_CLASS}
              >
                Host a hackathon with us
              </a>
              <p className="text-center font-mono text-xs text-[#6c717c] sm:text-left">
                Organizer: Daniel Colomer
              </p>
            </div>
          </div>
        </div>
      </section>
    </MarketingPageShell>
  );
}
