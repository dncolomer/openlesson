"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { ArrowRight, ExternalLink, Mail, MapPin, Moon, Sun } from "lucide-react";
import { AYCL_HACKATHONS } from "@/lib/marketing/hackathons";
import { THERMOSYNTHESIS } from "@/lib/marketing/thermosynthesis";

const PRIMARY_BUTTON_CLASS =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[var(--thermo-accent)] px-6 text-sm font-medium text-[var(--thermo-accent-fg)] transition-all duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--thermo-fg)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--thermo-bg)] active:scale-[0.98]";

const PRIMARY_BUTTON_SM_CLASS =
  "inline-flex h-9 items-center justify-center gap-2 rounded-md bg-[var(--thermo-accent)] px-4 text-sm font-medium text-[var(--thermo-accent-fg)] transition-all duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--thermo-fg)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--thermo-bg)] active:scale-[0.98]";

const PRIMARY_BUTTON_DEFAULT_CLASS =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[var(--thermo-accent)] px-5 text-sm font-medium text-[var(--thermo-accent-fg)] transition-all duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--thermo-fg)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--thermo-bg)] active:scale-[0.98]";

const HERO_OUTLINE_BUTTON_CLASS =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/30 bg-transparent px-6 text-sm font-medium text-white transition-all duration-150 ease-out hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0f] active:scale-[0.98]";

const INPUT_CLASS =
  "h-10 w-full rounded-md border border-[var(--thermo-border)] bg-[var(--thermo-bg)] px-3 text-sm text-[var(--thermo-fg)] outline-none placeholder:text-[var(--thermo-subtle)] focus:ring-2 focus:ring-[var(--thermo-fg)]/20 disabled:opacity-50";

const TEXTAREA_CLASS =
  "min-h-24 w-full rounded-md border border-[var(--thermo-border)] bg-[var(--thermo-bg)] px-3 py-2 text-sm text-[var(--thermo-fg)] outline-none placeholder:text-[var(--thermo-subtle)] focus:ring-2 focus:ring-[var(--thermo-fg)]/20 disabled:opacity-50";

const PAST_EVENTS = AYCL_HACKATHONS.filter((event) => event.id !== "ground-state");

export function ThermosynthesisPage({
  showPastEvents = true,
}: {
  showPastEvents?: boolean;
}) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const sectionLinks = [
    { href: "#about", label: "About" },
    { href: "#programme", label: "Programme" },
    { href: "#keynote", label: "Keynote" },
    { href: "#support", label: "Support" },
    { href: "#venue", label: "Venue" },
    ...(showPastEvents && PAST_EVENTS.length > 0
      ? [{ href: "#past-events", label: "Past events" }]
      : []),
  ];

  return (
    <div
      data-thermosynthesis-page
      data-thermo-theme={theme}
      className="thermo-page min-h-dvh bg-[var(--thermo-bg)] text-[var(--thermo-fg)] transition-colors duration-200"
    >
      <div className="sticky top-[73px] z-30 border-b border-[var(--thermo-border-subtle)] bg-[var(--thermo-bg)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <a href="#top" className="text-sm font-medium tracking-tight text-[var(--thermo-fg)]">
            {THERMOSYNTHESIS.name}
          </a>
          <nav
            aria-label="Thermosynthesis sections"
            className="hidden items-center gap-6 md:flex"
          >
            {sectionLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-[var(--thermo-muted)] transition-colors hover:text-[var(--thermo-fg)]"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              className="flex size-9 items-center justify-center rounded-md text-[var(--thermo-muted)] transition-colors hover:text-[var(--thermo-fg)]"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              title={`Theme: ${theme}`}
            >
              {theme === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </button>
            <a href="#register" className={PRIMARY_BUTTON_SM_CLASS}>
              Register
            </a>
          </div>
        </div>
      </div>

      <main id="top">
        <HeroSection />
        <AboutSection />
        <ProgrammeSection />
        <KeynoteSection />
        <SupportSection />
        <VenueSection />
        <RegisterSection />
        {showPastEvents && PAST_EVENTS.length > 0 ? <PastEventsSection /> : null}
      </main>

      <EventFooterStrip />
    </div>
  );
}

function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-[#0a0a0f]">
      <div className="absolute inset-0">
        <Image
          src={THERMOSYNTHESIS.images.hero}
          alt=""
          fill
          priority
          unoptimized
          className="object-cover object-right-bottom"
          sizes="100vw"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0f] via-[#0a0a0f]/80 to-transparent" />
      <div className="relative mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28 lg:py-36">
        <p className="thermo-fade-in text-sm text-neutral-400">
          {THERMOSYNTHESIS.venueLine} / {THERMOSYNTHESIS.dateStatus}
        </p>
        <h1 className="thermo-fade-in thermo-fade-in-delay-1 mt-4 text-4xl font-medium tracking-tight text-white sm:text-5xl lg:text-6xl">
          {THERMOSYNTHESIS.name}
        </h1>
        <p className="thermo-fade-in thermo-fade-in-delay-2 mt-6 max-w-xl text-lg text-neutral-300 sm:text-xl">
          {THERMOSYNTHESIS.heroLead}
        </p>
        <div className="thermo-fade-in thermo-fade-in-delay-3 mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href="#register"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-white px-6 text-sm font-medium text-black transition-all duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0f] active:scale-[0.98]"
          >
            Register interest
          </a>
          <a href="#about" className={HERO_OUTLINE_BUTTON_CLASS}>
            Learn more
          </a>
        </div>
      </div>
    </section>
  );
}

function AboutSection() {
  return (
    <section id="about" className="scroll-mt-32 border-t border-[var(--thermo-border-subtle)]">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="text-sm text-[var(--thermo-muted)]">About</p>
        <h2 className="mt-3 text-2xl font-medium tracking-tight sm:text-3xl">
          Why Thermo AI?
        </h2>
        <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="space-y-4 text-[var(--thermo-muted)]">
            {THERMOSYNTHESIS.aboutLeft.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <div className="space-y-4 text-[var(--thermo-muted)]">
            {THERMOSYNTHESIS.aboutRight.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ProgrammeSection() {
  return (
    <section
      id="programme"
      className="scroll-mt-32 border-t border-[var(--thermo-border-subtle)] bg-[var(--thermo-surface)]"
    >
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="text-sm text-[var(--thermo-muted)]">Programme</p>
        <h2 className="mt-3 text-2xl font-medium tracking-tight sm:text-3xl">
          Three days
        </h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {THERMOSYNTHESIS.programmeDays.map((day) => (
            <article
              key={day.day}
              className="rounded-lg border border-[var(--thermo-border)] bg-[var(--thermo-bg)] p-6"
            >
              <p className="text-xs text-[var(--thermo-muted)]">
                {day.day} / {day.date}
              </p>
              <h3 className="mt-2 text-lg font-medium">{day.title}</h3>
              <p className="mt-3 text-sm text-[var(--thermo-muted)]">{day.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function KeynoteSection() {
  return (
    <section id="keynote" className="scroll-mt-32 border-t border-[var(--thermo-border-subtle)]">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="text-sm text-[var(--thermo-muted)]">Keynote</p>
        <h2 className="mt-3 text-2xl font-medium tracking-tight sm:text-3xl">
          Saturday keynote
        </h2>
        <div className="mt-8 flex items-start gap-6">
          <Image
            src={THERMOSYNTHESIS.images.keynote}
            alt={THERMOSYNTHESIS.keynoteSpeaker}
            width={80}
            height={80}
            unoptimized
            className="size-20 shrink-0 rounded-full object-cover"
          />
          <div>
            <h3 className="text-xl font-medium">{THERMOSYNTHESIS.keynoteSpeaker}</h3>
            <p className="mt-1 text-sm text-[var(--thermo-muted)]">
              {THERMOSYNTHESIS.keynoteSchedule}
            </p>
            <p className="mt-4 text-[var(--thermo-muted)]">{THERMOSYNTHESIS.keynoteSummary}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function SupportSection() {
  const percentage = (THERMOSYNTHESIS.fundedGbp / THERMOSYNTHESIS.fundingGoalGbp) * 100;

  return (
    <section
      id="support"
      className="scroll-mt-32 border-t border-[var(--thermo-border-subtle)] bg-[var(--thermo-surface)]"
    >
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="text-sm text-[var(--thermo-muted)]">Support</p>
        <h2 className="mt-3 text-2xl font-medium tracking-tight sm:text-3xl">
          Help make it happen
        </h2>
        <p className="mt-4 max-w-2xl text-[var(--thermo-muted)]">
          {THERMOSYNTHESIS.name} is a non-profit event.
        </p>

        <div className="mt-10 max-w-xl">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium">
              £{THERMOSYNTHESIS.fundedGbp.toLocaleString()} of £
              {THERMOSYNTHESIS.fundingGoalGbp.toLocaleString()}
            </span>
          </div>
          <div className="mt-3 h-4 w-full overflow-hidden rounded-full bg-[var(--thermo-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--thermo-fg)] transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-[var(--thermo-muted)]">
            Self-funded by {THERMOSYNTHESIS.organiser} and {THERMOSYNTHESIS.coOrganiser}
          </p>
        </div>

        <div className="mt-10">
          <p className="text-[var(--thermo-muted)]">
            We&apos;re looking for contributions from £1k to £5k. Get in touch.
          </p>
          <div className="mt-6">
            <a
              href={`mailto:${THERMOSYNTHESIS.contactEmail}?subject=${encodeURIComponent(`${THERMOSYNTHESIS.name} support`)}`}
              className={PRIMARY_BUTTON_DEFAULT_CLASS}
            >
              Get in touch
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function VenueSection() {
  return (
    <section id="venue" className="scroll-mt-32 border-t border-[var(--thermo-border-subtle)]">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="text-sm text-[var(--thermo-muted)]">Venue</p>
        <h2 className="mt-3 text-2xl font-medium tracking-tight sm:text-3xl">
          {THERMOSYNTHESIS.venueLine}
        </h2>

        <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <p className="text-[var(--thermo-muted)]">{THERMOSYNTHESIS.venueDescription}</p>
            <div className="mt-6 flex items-start gap-3 text-sm text-[var(--thermo-muted)]">
              <MapPin className="mt-0.5 size-4 shrink-0" />
              <div>
                <p>{THERMOSYNTHESIS.address}</p>
                <p className="mt-1">{THERMOSYNTHESIS.nearestStation}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-4">
              <a
                href={THERMOSYNTHESIS.venueUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-[var(--thermo-muted)] underline underline-offset-4 hover:text-[var(--thermo-fg)]"
              >
                {THERMOSYNTHESIS.venueLabel}
              </a>
              <a
                href={THERMOSYNTHESIS.mapsLinkUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-[var(--thermo-muted)] underline underline-offset-4 hover:text-[var(--thermo-fg)]"
              >
                Open in Google Maps
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <div className="relative aspect-video overflow-hidden rounded-lg">
              <Image
                src={THERMOSYNTHESIS.images.hall}
                alt="The Elizabethan Hall at Gray's Inn"
                fill
                unoptimized
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
            <Image
              src={THERMOSYNTHESIS.images.square}
              alt="South Square at Gray's Inn"
              fill
              unoptimized
              className="object-cover"
              sizes="(max-width: 640px) 50vw, 33vw"
            />
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
            <Image
              src={THERMOSYNTHESIS.images.walks}
              alt="The Walks at Gray's Inn"
              fill
              unoptimized
              className="object-cover"
              sizes="(max-width: 640px) 50vw, 33vw"
            />
          </div>
          <div className="col-span-2 aspect-[4/3] overflow-hidden rounded-lg sm:col-span-1">
            <iframe
              src={THERMOSYNTHESIS.mapsEmbedUrl}
              title="Gray's Inn location on Google Maps"
              className="size-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function RegisterSection() {
  const prefix = useId().replace(/:/g, "");
  const id = (field: string) => `${prefix}-${field}`;

  return (
    <section
      id="register"
      className="scroll-mt-32 border-t border-[var(--thermo-border-subtle)] bg-[var(--thermo-surface)]"
    >
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="text-sm text-[var(--thermo-muted)]">Register</p>
        <h2 className="mt-3 text-2xl font-medium tracking-tight sm:text-3xl">
          Join us in London
        </h2>
        <p className="mt-4 max-w-2xl text-[var(--thermo-muted)]">
          {THERMOSYNTHESIS.registerLead}
        </p>

        <div className="mt-10 max-w-xl">
          <form
            onSubmit={(event) => event.preventDefault()}
            className="flex flex-col gap-4 rounded-lg border border-[var(--thermo-border)] bg-[var(--thermo-bg)] p-6"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor={id("name")} className="text-sm font-medium">
                  Name
                </label>
                <input
                  id={id("name")}
                  name="name"
                  autoComplete="name"
                  required
                  className={INPUT_CLASS}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor={id("email")} className="text-sm font-medium">
                  Email
                </label>
                <input
                  id={id("email")}
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor={id("aff")} className="text-sm font-medium">
                Affiliation or organisation (optional)
              </label>
              <input
                id={id("aff")}
                name="affiliation"
                placeholder="Lab, college, company"
                className={INPUT_CLASS}
              />
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm text-[var(--thermo-muted)]">
                Which days will you attend?
              </legend>
              {THERMOSYNTHESIS.dayOptions.map((option) => (
                <label
                  key={option.value}
                  htmlFor={`${prefix}-days-${option.value}`}
                  className="flex items-center gap-3 text-sm"
                >
                  <input
                    id={`${prefix}-days-${option.value}`}
                    type="checkbox"
                    name="days"
                    value={option.value}
                    className="size-4 shrink-0 accent-[var(--thermo-fg)]"
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>

            <div className="flex flex-col gap-2">
              <label htmlFor={id("notes")} className="text-sm font-medium">
                Notes (optional)
              </label>
              <textarea
                id={id("notes")}
                name="notes"
                placeholder="Anything you'd like us to know"
                className={TEXTAREA_CLASS}
              />
            </div>

            <p className="text-xs text-[var(--thermo-muted)]">{THERMOSYNTHESIS.registerNote}</p>

            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                disabled
                className={`${PRIMARY_BUTTON_CLASS} w-full disabled:pointer-events-none disabled:opacity-40 sm:w-auto`}
              >
                Registration opens {THERMOSYNTHESIS.registrationOpens}
              </button>
              <a
                href={THERMOSYNTHESIS.siteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-[var(--thermo-muted)] underline underline-offset-4 hover:text-[var(--thermo-fg)]"
              >
                thermopilled.eu
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

function PastEventsSection() {
  return (
    <section
      id="past-events"
      className="scroll-mt-32 border-t border-[var(--thermo-border-subtle)]"
    >
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="text-sm text-[var(--thermo-muted)]">Past events</p>
        <h2 className="mt-3 text-2xl font-medium tracking-tight sm:text-3xl">
          Previous gatherings
        </h2>
        <div className="mt-8 grid gap-6">
          {PAST_EVENTS.map((event) => (
            <Link
              key={event.id}
              href={event.href}
              data-hackathon-card={event.id}
              className="group grid overflow-hidden rounded-lg border border-[var(--thermo-border)] bg-[var(--thermo-surface)] transition-colors hover:border-[var(--thermo-muted)] lg:grid-cols-12"
            >
              <div className="relative aspect-[16/10] bg-[#0a0a0f] lg:col-span-5 lg:aspect-auto lg:min-h-[14rem]">
                <Image
                  src={event.image}
                  alt={event.title}
                  fill
                  unoptimized
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 42vw"
                />
              </div>
              <div className="flex flex-col justify-center p-6 lg:col-span-7">
                <p className="text-xs text-[var(--thermo-muted)]">
                  {[event.status, event.host, event.date].filter(Boolean).join(" / ")}
                </p>
                <h3 className="mt-2 text-xl font-medium tracking-tight text-[var(--thermo-fg)]">
                  {event.title}
                </h3>
                <p className="mt-3 text-sm text-[var(--thermo-muted)]">{event.description}</p>
                <div className="mt-5 flex items-center justify-between gap-3 text-sm">
                  <span className="text-xs text-[var(--thermo-muted)]">{event.location}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--thermo-fg)]">
                    View event
                    <ArrowRight
                      size={14}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function EventFooterStrip() {
  return (
    <section className="border-t border-[var(--thermo-border-subtle)] bg-[var(--thermo-bg)]">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-medium">{THERMOSYNTHESIS.name}</p>
            <p className="mt-1 text-sm text-[var(--thermo-muted)]">
              {THERMOSYNTHESIS.venueLine} / {THERMOSYNTHESIS.dateStatus}
            </p>
            <p className="mt-4 text-sm text-[var(--thermo-muted)]">
              Organised by {THERMOSYNTHESIS.organiser} with {THERMOSYNTHESIS.coOrganiser}
            </p>
          </div>
          <div className="flex flex-col gap-2 text-sm text-[var(--thermo-muted)] sm:items-end">
            <div className="flex items-center gap-2">
              <Mail className="size-4" />
              <a
                href={`mailto:${THERMOSYNTHESIS.contactEmail}`}
                className="underline underline-offset-4 hover:text-[var(--thermo-fg)]"
              >
                {THERMOSYNTHESIS.contactEmail}
              </a>
            </div>
            <a
              href={THERMOSYNTHESIS.siteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-[var(--thermo-fg)]"
            >
              thermopilled.eu
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
