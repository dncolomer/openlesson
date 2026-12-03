import type { HTMLAttributes, ReactNode } from "react";
import { SessionConsoleMarks, SessionConsoleScan } from "@/components/session-view/session-console-marks";
import { cn } from "@/lib/utils";

/** Same hairline the session rail uses. Square, black, white edge. */
export const CONSOLE_FRAME_CLASS = "relative border border-white/40 bg-black";

export const CONSOLE_LABEL_CLASS =
  "pointer-events-none font-mono text-[9px] uppercase tracking-[0.28em] text-white/50";

/** Deep warm charcoal ground for public Nocturne pages. */
export const PUBLIC_FIELD_BG_CLASS = "bg-[#111110]";

export const PUBLIC_FIELD_STILLS = [
  "/aesthetics/Greco-futurism/HHnTrgVaQAAP-_3.jpeg",
  "/aesthetics/Greco-futurism/HHnTrf2acAA1Juo.jpeg",
  "/aesthetics/Greco-futurism/HHnTrlMaAAAg_4I.jpeg",
  "/aesthetics/Greco-futurism/HHnTrjJbQAAOz7K.jpeg",
] as const;

export const PUBLIC_FIELD_DEFAULT_STILL = PUBLIC_FIELD_STILLS[3];

/**
 * Public page field: Greco-futurist still emerging softly from deep warm charcoal,
 * veiled like an architectural silhouette in a night museum.
 */
export function PublicPageField({
  image = PUBLIC_FIELD_DEFAULT_STILL,
  className,
}: {
  image?: string;
  className?: string;
}) {
  const still = image.trim();
  return (
    <>
      <div
        aria-hidden
        data-public-field=""
        className={cn("pointer-events-none fixed inset-0 z-0", PUBLIC_FIELD_BG_CLASS, className)}
      />
      {still ? (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-0 bg-cover bg-fixed bg-center opacity-[0.24] saturate-[0.82]"
          style={{ backgroundImage: `url(${still})` }}
        />
      ) : null}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 55% at 50% 0%, rgba(17,17,16,0.52) 0%, rgba(17,17,16,0.88) 56%, rgba(17,17,16,0.98) 100%)",
        }}
      />
    </>
  );
}

/**
 * Subtle nocturnal ambient wash over the architectural field.
 */
export function PublicConsoleWash({
  className,
  style,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-console-field=""
      aria-hidden
      {...rest}
      className={cn("pointer-events-none fixed inset-0 z-[1] overflow-hidden", className)}
      style={style}
    >
      <div
        className="absolute inset-x-0 top-0 h-[38rem]"
        style={{
          background:
            "radial-gradient(ellipse 65% 50% at 50% -10%, rgba(210, 164, 104, 0.08) 0%, transparent 72%)",
        }}
      />
    </div>
  );
}

/**
 * Panel frame: hairline, corner brackets, faint scan, optional mono index.
 * Body copy stays in the children.
 */
export function ConsoleFrame({
  label,
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { label?: ReactNode }) {
  return (
    <div data-console-frame="" {...rest} className={cn(CONSOLE_FRAME_CLASS, className)}>
      <SessionConsoleScan />
      <SessionConsoleMarks />
      {label != null && label !== false ? (
        <p data-console-frame-label="" className={`relative z-[2] px-3 pt-2 ${CONSOLE_LABEL_CLASS}`}>
          {label}
        </p>
      ) : null}
      <div className="relative z-[2] min-h-0">{children}</div>
    </div>
  );
}

/**
 * Full-page shell for auth, legal, and list screens.
 * The field stays inside the page so it does not cover a photo wash.
 */
export function ConsolePage({
  label = "01",
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { label?: ReactNode }) {
  return (
    <div
      data-console-frame=""
      {...rest}
      className={cn(
        "relative flex min-h-screen flex-col border border-white/40 bg-black text-zinc-200",
        className,
      )}
    >
      <div
        data-console-field=""
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <SessionConsoleScan />
        <SessionConsoleMarks />
      </div>
      {label != null && label !== false ? (
        <p
          data-console-frame-label=""
          className={`pointer-events-none absolute bottom-3 left-3 z-[4] ${CONSOLE_LABEL_CLASS}`}
        >
          {label}
        </p>
      ) : null}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
