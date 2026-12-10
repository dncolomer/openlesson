"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import {
  FALLBACK_AESTHETIC_IMAGES,
  resolveIleWorkAestheticImage,
  sessionTopicCardStill,
} from "@/lib/aesthetics";
import { SESSION_TOPIC_CARD_REM, formatLearnElapsedClock } from "@/lib/session-sidebar";

import { useSurfaceAestheticImages } from "@/lib/use-surface-aesthetic-images";
import {
  ROOKMERE_COURSE_CARD,
  ROOKMERE_CREST_PATH,
  isRookmereSessionSidebarStyle,
} from "@/lib/demo/rookmere-brand";
import { useSessionSidebarStyle } from "@/lib/use-session-sidebar-style";
import type { SessionSidebarStyle } from "@/lib/session-sidebar-style";

export type SessionTopicCardInput = {
  id?: string;
  label?: string;
  keyword?: string;
  description?: string;
  focused?: boolean;
  image?: string;
};

/** One chapter for the sidebar. Extra labels are not shown. */
export function sessionSidebarTopic(
  labels: readonly SessionTopicCardInput[] | null | undefined,
): { id: string; title: string; image?: string } {
  const row = (labels ?? []).find((item) => item.focused) ?? (labels ?? [])[0];
  if (!row) return { id: "topic", title: "Topic" };
  const title =
    String(row.description || "").trim() ||
    String(row.keyword || "").trim() ||
    String(row.label || "").trim() ||
    "Topic";
  const id = String(row.id || "").trim() || "topic";
  const image = String(row.image || "").trim();
  const description = String(row.description || "").trim();
  return {
    id,
    title,
    ...(image ? { image } : {}),
    ...(description ? { description } : {}),
  };
}

/** Elapsed Learn clock. It does not clear the board. */
export function SessionElapsedTimer({ startedAt }: { startedAt?: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const start = startedAt ? new Date(startedAt).getTime() : now;
  const elapsed = Number.isFinite(start) ? now - start : 0;
  return (
    <span
      data-learn-elapsed-timer
      className="font-mono text-lg font-semibold uppercase tracking-wider text-white tabular-nums"
      title="Time worked"
    >
      {formatLearnElapsedClock(elapsed)}
    </span>
  );
}

const SessionTopicCardTimerContext = createContext<ReactNode>(null);

/** Sidebar clock rendered inside the topic card, over the still. */
export function SessionTopicCardTimerProvider({
  timer,
  children,
}: {
  timer: ReactNode;
  children: ReactNode;
}) {
  return (
    <SessionTopicCardTimerContext.Provider value={timer}>
      {children}
    </SessionTopicCardTimerContext.Provider>
  );
}

/**
 * Cover for the session's one chapter. It does not switch chapters.
 */
export function SessionTopicCard({
  id,
  title,
  image,
  customUrls,
  systemImages,
  sidebarStyle: sidebarStyleProp,
}: {
  id: string;
  title: string;
  image?: string | null;
  description?: string | null;
  customUrls?: readonly string[] | null;
  systemImages?: readonly string[] | null;
  sidebarStyle?: SessionSidebarStyle | null;
}) {
  const explicitCustom = customUrls && customUrls.length > 0 ? customUrls : null;
  const explicitSystem = systemImages && systemImages.length > 0 ? systemImages : null;
  const surface = useSurfaceAestheticImages(explicitCustom ?? explicitSystem ?? undefined);
  const fetchedCustom =
    !explicitCustom &&
    !explicitSystem &&
    surface.source === "packages" &&
    surface.images.length > 0 &&
    surface.images.every((url) => !url.startsWith("/aesthetics/"))
      ? surface.images
      : [];
  const resolvedCustom = explicitCustom ?? fetchedCustom;
  const poolsPending = !explicitCustom && !explicitSystem && surface.source === "pending";
  const resolvedSystem =
    resolvedCustom.length > 0
      ? []
      : explicitSystem
        ? explicitSystem
        : poolsPending
          ? []
          : surface.source === "fallback" || surface.source === "packages"
            ? surface.images
            : [];
  const loadedSidebarStyle = useSessionSidebarStyle();
  const sidebarStyle = sidebarStyleProp ?? loadedSidebarStyle;
  const styledCustom = sidebarStyle.backgroundImage
    ? [
        sidebarStyle.backgroundImage,
        ...resolvedCustom.filter((url) => url !== sidebarStyle.backgroundImage),
      ]
    : resolvedCustom;
  const still = sessionTopicCardStill({
    id,
    assigned: sidebarStyle.backgroundImage || image,
    customUrls: styledCustom,
    systemImages: resolvedSystem,
    allowSystemFallback: !poolsPending,
  });
  const heading = title.trim() || "Topic";
  const timer = useContext(SessionTopicCardTimerContext);
  const height = `var(--session-topic-card-height, ${SESSION_TOPIC_CARD_REM}rem)`;
  const rookmere = isRookmereSessionSidebarStyle(sidebarStyle);
  if (rookmere) {
    return (
      <div
        data-session-topic-card={id}
        data-session-topic-card-static="true"
        data-rookmere-topic-card=""
        aria-label={heading}
        className="relative w-full min-w-0 max-w-full shrink-0 overflow-hidden border-b"
        style={{
          height,
          minHeight: height,
          borderColor: sidebarStyle.tokens.border,
          backgroundColor: "#f3efe6",
        }}
      >
        <div className="relative z-10 flex h-full w-full flex-col px-2.5 pb-2 pt-2.5">
          <div className="flex min-w-0 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ROOKMERE_CREST_PATH}
              alt=""
              width={36}
              height={40}
              className="h-10 w-9 shrink-0 object-contain"
            />
            <div className="min-w-0 leading-tight">
              <p className="font-[family-name:var(--font-arch-sans)] text-[9px] font-semibold uppercase tracking-[0.22em] text-[#7a6a55]">
                University of
              </p>
              <p className="font-[family-name:var(--font-rookmere-serif)] text-[15px] font-bold tracking-wide text-[#1a2433]">
                ROOKMERE
              </p>
            </div>
          </div>
          <p
            data-rookmere-course-card=""
            className="mt-2 border border-[#c4a574]/50 bg-[#f6f7f9] px-2 py-1.5 font-[family-name:var(--font-arch-sans)] text-[10px] leading-snug text-[#1a2433]"
          >
            {ROOKMERE_COURSE_CARD}
          </p>
          <span className="mt-auto">{timer}</span>
        </div>
      </div>
    );
  }
  return (
    <div
      data-session-topic-card={id}
      data-session-topic-card-static="true"
      aria-label={heading}
      className="relative w-full min-w-0 max-w-full shrink-0 overflow-hidden border-b bg-black"
      style={{
        height,
        minHeight: height,
        borderColor: sidebarStyle.tokens.border,
        backgroundColor: sidebarStyle.tokens.background,
      }}
    >
      <span
        data-session-topic-card-image
        data-ile-chapter-chip-image
        aria-hidden
        className="absolute inset-0 bg-cover bg-center"
        style={still ? { backgroundImage: `url(${still})` } : undefined}
      />
      <span
        aria-hidden
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to top, ${sidebarStyle.tokens.overlay}, transparent 55%, ${sidebarStyle.tokens.overlay})`,
        }}
      />
      <span className="relative z-10 flex h-full w-full flex-col items-start justify-end gap-1 px-2 pb-2">
        {timer}
      </span>
    </div>
  );
}

export type IleWorkDockLabel = {
  id: string;
  label: string;
  keyword?: string;
  focused?: boolean;
  status?: "idle" | "loading" | "attention";
  image?: string;
};

export function IleWorkDockChip({
  work,
  expanded = false,
  compact = false,
  fill = false,
  aestheticImages = [],
  onClick,
  caption,
}: {
  work: IleWorkDockLabel;
  expanded?: boolean;
  compact?: boolean;
  /** Stretch to the grid cell. The sidebar dock uses this so chips do not form a scrolling row. */
  fill?: boolean;
  aestheticImages?: readonly string[];
  onClick?: () => void;
  caption?: string;
}) {
  const chipSize = compact ? "h-16 w-[5.5rem]" : "h-24 w-[7rem]";
  const sizeClass = fill ? "h-24 w-full min-w-0" : chipSize;
  const surface = useSurfaceAestheticImages(aestheticImages);
  const dockImages =
    surface.source === "fallback" ? FALLBACK_AESTHETIC_IMAGES : surface.images;
  const chipImage = resolveIleWorkAestheticImage({
    id: work.id,
    assigned: work.image,
    images: surface.source === "pending" ? undefined : dockImages,
  });
  const keyword = work.keyword?.trim();
  const status = work.status ?? "idle";
  const interactive = typeof onClick === "function";
  const className = `relative flex ${sizeClass} ${fill ? "max-w-full" : "shrink-0"} flex-col items-stretch justify-end overflow-hidden rounded-none border ${
    expanded
      ? "border-white shadow-[0_0_0_1px_#fff,0_12px_28px_rgba(0,0,0,0.55)]"
      : "border-white/25 hover:border-white/70"
  }`;
  const body = (
    <>
      <span
        data-ile-chapter-chip-image
        aria-hidden
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${chipImage})` }}
      />
      <span
        aria-hidden
        className={`absolute inset-0 ${
          expanded
            ? "bg-gradient-to-t from-black/80 via-black/25 to-black/5"
            : "bg-gradient-to-t from-black/90 via-black/50 to-black/20"
        }`}
      />
      {status === "attention" && !expanded ? (
        <span
          data-ile-chapter-chip-attention
          title="Needs attention"
          className="absolute right-1 top-1 z-20 flex size-5 items-center justify-center border border-amber-300/80 bg-black/75 text-amber-300"
        >
          <AlertTriangle className="size-3" strokeWidth={2.4} aria-hidden />
          <span className="sr-only">Needs attention</span>
        </span>
      ) : null}
      <span className="relative z-10 flex flex-col items-start px-1.5 pb-1.5 pt-6">
        <span className="max-w-full truncate font-mono text-[9px] uppercase tracking-wider text-white/75">
          {work.label}
        </span>
        {keyword ? (
          <span
            data-ile-chapter-chip-keyword
            className="line-clamp-2 max-w-full text-left font-mono text-[11px] font-semibold uppercase leading-tight tracking-wide text-white"
          >
            {keyword}
          </span>
        ) : null}
        <span className="font-mono text-[9px] uppercase tracking-wider text-white/70">
          {caption ?? (expanded ? "Open" : "Docked")}
        </span>
      </span>
      {status === "loading" ? (
        <span
          data-ile-chapter-chip-loading
          aria-hidden
          className="absolute inset-x-0 bottom-0 z-20 h-1 overflow-hidden bg-white/15"
        >
          <span className="block h-full w-1/3 animate-ile-dock-indeterminate bg-white" />
        </span>
      ) : null}
    </>
  );
  if (interactive) {
    return (
      <button
        type="button"
        data-ile-open-work-chip={work.id}
        data-ile-open-work-focused={work.focused ? "true" : undefined}
        data-ile-chapter-minimized={expanded ? undefined : "true"}
        data-ile-chapter-chip-status={status}
        onClick={onClick}
        title={keyword ? `${work.label} · ${keyword}` : work.label}
        className={className}
      >
        {body}
      </button>
    );
  }
  return (
    <div
      data-ile-open-work-chip={work.id}
      data-ile-chapter-chip-status={status}
      title={keyword ? `${work.label} · ${keyword}` : work.label}
      className={className}
    >
      {body}
    </div>
  );
}

/** One chosen topic, drawn as the static sidebar card. */
export function SessionTopicChapter({
  id,
  keyword,
  image,
  customUrls,
  systemImages,
}: {
  id: string;
  keyword: string;
  image?: string | null;
  customUrls?: readonly string[] | null;
  systemImages?: readonly string[] | null;
}) {
  const title = keyword.trim() || "Topic";
  return (
    <div data-session-topic-chapter={id} className="w-full min-w-0">
      <SessionTopicCard
        id={id}
        title={title}
        image={image}
        customUrls={customUrls}
        systemImages={systemImages}
      />
    </div>
  );
}
