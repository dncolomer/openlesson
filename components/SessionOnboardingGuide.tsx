"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import { PracticeVoiceChallenge } from "@/components/PracticeVoiceChallenge";
import { loadLocaleBundle, translateWithLocale } from "@/lib/i18n";
import { toSpeechBcp47 } from "@/lib/tutoring-languages";
import { ileWorkspaceStartAllowed } from "@/lib/practice-voice-challenge";
import {
  clampIleSessionInsightGoal,
  ILE_SESSION_INSIGHT_GOAL_DEFAULT,
} from "@/lib/work-canvas-session";

type OnboardingVariant = "ile" | "tap" | "scout";

export type SessionOnboardingGuideProps = {
  variant?: OnboardingVariant;
  /** Tutoring language for copy (falls back to English). */
  language?: string;
  /** Sidebar card (TAP briefing) vs centered float (Helios panel). */
  presentation?: "sidebar" | "floating";
  /** When true, the last slide shows a primary start/play control. */
  showStartAction?: boolean;
  onStart?: () => void;
  isStarting?: boolean;
  /**
   * TAP Learning Project Mode: use Project Mode copy (stash/solution in Thoughts tool,
   * no Helios dialogue). Learning Mode keeps the default TAP Learning strings.
   */
  projectMode?: boolean;
  /** TAP-only: replaces the default last-slide play button (e.g. topic cards). */
  renderStep3Action?: () => ReactNode;
  /** TAP-only: hide the quote block on the last slide when showing topic cards. */
  hideStep3Quote?: boolean;
  /** Prepare and Drill: drop the first of the two welcome screens. */
  omitIntroSlide?: boolean;
  /** Optional hero image for step 1 (TAP placeholder; overrides TAP Learning video if set). */
  stepImages?: [string | undefined, string | undefined];
  /** Optional override for TAP Learning step 1 grid-pan clip. */
  step1VideoSrc?: string;
  /**
   * TAP Learning session goal: empty insight slots to fill. Comes from difficulty
   * `minInsightsPerChapter` (clamped 1–5). Ignored for TAP.
   */
  insightGoalCount?: number;
  className?: string;
  /** When false, skip the speak-aloud gate. Map Learn and legacy flows keep the default. */
  audioEnforced?: boolean;
};

const STEP1_ILE_GRID_PAN_VIDEO = "/animations/grid_pan.mp4";
const STEP1_TAP_SPEAKING_VIDEO = "/animations/speaking.mp4";

function OnboardingQuote({ text, author }: { text: string; author?: string }) {
  const attribution = author?.trim();

  return (
    <figure className="relative mb-5 overflow-hidden rounded-none border border-white/10 bg-gradient-to-br from-white/[0.06] via-white/[0.02] to-transparent px-6 py-6 sm:px-8 sm:py-7">
      <div
        className="pointer-events-none absolute left-3 top-3 sm:left-4 sm:top-4 font-serif text-[4.5rem] leading-none text-white/15 select-none"
        aria-hidden
      >
        &ldquo;
      </div>
      <div
        className="pointer-events-none absolute right-3 bottom-3 sm:right-4 sm:bottom-4 font-serif text-[4.5rem] leading-none text-white/15 select-none"
        aria-hidden
      >
        &rdquo;
      </div>
      <blockquote className="relative px-1 sm:px-2">
        <p className="pl-6 font-serif text-[1.05rem] italic leading-[1.65] tracking-tight text-white sm:pl-7 sm:text-lg sm:leading-[1.7]">
          {text}
        </p>
        {attribution ? (
          <figcaption className="mt-4 pl-6 text-[11px] font-medium uppercase tracking-[0.14em] text-white/75 sm:pl-7">
            <span className="text-white/40" aria-hidden>
              —
            </span>{" "}
            {attribution}
          </figcaption>
        ) : null}
      </blockquote>
      <div
        className="pointer-events-none absolute bottom-0 right-0 h-px w-2/3 bg-gradient-to-l from-white/20 to-transparent"
        aria-hidden
      />
    </figure>
  );
}

function StepVisual({
  alt,
  placeholderLabel,
  imageSrc,
  videoSrc,
  isActive = true,
}: {
  alt: string;
  placeholderLabel: string;
  imageSrc?: string;
  videoSrc?: string;
  isActive?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoSrc) return;
    if (isActive) {
      void video.play().catch(() => {});
      return;
    }
    video.pause();
    video.currentTime = 0;
  }, [isActive, videoSrc]);

  if (videoSrc) {
    return (
      <video
        ref={videoRef}
        src={videoSrc}
        autoPlay
        loop
        muted
        playsInline
        disablePictureInPicture
        controls={false}
        controlsList="nodownload noplaybackrate noremoteplayback"
        className="pointer-events-none h-full w-full object-cover"
        aria-label={alt}
      />
    );
  }

  if (imageSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- dynamic aesthetic URL
      <img
        src={imageSrc}
        alt={alt}
        className="h-full w-full object-cover"
        decoding="async"
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-neutral-900 via-neutral-950 to-black px-4 text-center">
      <LayoutGrid className="size-8 text-neutral-600" aria-hidden />
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-600">
        {placeholderLabel}
      </span>
    </div>
  );
}

export function SessionOnboardingGuide({
  variant = "ile",
  language,
  presentation = "sidebar",
  showStartAction = false,
  onStart,
  isStarting = false,
  projectMode = false,
  renderStep3Action,
  hideStep3Quote = false,
  omitIntroSlide = false,
  stepImages,
  step1VideoSrc = STEP1_ILE_GRID_PAN_VIDEO,
  insightGoalCount = ILE_SESSION_INSIGHT_GOAL_DEFAULT,
  className = "",
  audioEnforced = false,
}: SessionOnboardingGuideProps) {
  const [step, setStep] = useState(0);
  const [, setLocaleLoaded] = useState(0);
  const lang = language ?? "en";

  useEffect(() => {
    if (lang === "en") return;
    let cancelled = false;
    void loadLocaleBundle(lang).then(() => {
      if (!cancelled) setLocaleLoaded((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  const prefix = `onboardingGuide.${variant}`;
  const insightCount = clampIleSessionInsightGoal(insightGoalCount);

  if (variant === "ile" && showStartAction && !renderStep3Action) {
    if (audioEnforced === false) {
      return (
        <div
          data-ile-voice-challenge=""
          data-ile-voice-optional=""
          className={`flex h-full min-h-0 w-full flex-1 items-center justify-center bg-[#0b0b0b] px-6 ${className}`}
        >
          <button
            type="button"
            className="border border-white bg-white px-6 py-3 text-sm font-semibold text-black"
            onClick={() => onStart?.()}
          >
            Start
          </button>
        </div>
      );
    }
    return (
      <div
        data-ile-voice-challenge=""
        className={`flex h-full min-h-0 w-full flex-1 items-center justify-center bg-[#0b0b0b] px-6 ${className}`}
      >
        <div className="w-full max-w-xl">
          <PracticeVoiceChallenge
            variant="ile"
            lang={toSpeechBcp47(lang)}
            onPass={() => {
              if (!ileWorkspaceStartAllowed(true)) return;
              onStart?.();
            }}
          />
        </div>
      </div>
    );
  }

  const tt = (key: string, params?: Record<string, string | number>) =>
    translateWithLocale(lang, `${prefix}.${key}`, params);

  /** Optional strings: missing keys resolve to the dotted path — treat that as absent. */
  const ttOptional = (key: string): string | null => {
    const fullKey = `${prefix}.${key}`;
    const value = translateWithLocale(lang, fullKey);
    if (!value || value === fullKey) return null;
    return value;
  };

  const guideCopy = (key: string): string => {
    if (audioEnforced) {
      return ttOptional(`${key}Audio`) ?? tt(key);
    }
    return tt(key);
  };

  const guideCopyOptional = (key: string): string | null => {
    if (audioEnforced) {
      return ttOptional(`${key}Audio`) ?? ttOptional(key);
    }
    return ttOptional(key);
  };

  /** Prefer Project Mode body when present; fall back to Learning Mode copy. */
  const lastStepBody = () => {
    if (variant === "ile" && projectMode) {
      if (audioEnforced) {
        return (
          ttOptional("step3.bodyProjectAudio") ??
          ttOptional("step3.bodyAudio") ??
          ttOptional("step3.bodyProject") ??
          tt("step3.body")
        );
      }
      return ttOptional("step3.bodyProject") ?? tt("step3.body");
    }
    return guideCopy("step3.body");
  };

  const lastStepTitle = () => {
    if (variant === "ile" && projectMode) {
      return ttOptional("step3.titleProject") ?? tt("step3.title");
    }
    return tt("step3.title");
  };

  type GuideSlide =
    | {
        kind: "visual";
        title: string;
        body: string;
        imageAlt: string;
        imageSrc?: string;
        videoSrc?: string;
        highlight?: string | null;
      }
    | {
        kind: "closing";
        title: string;
        body: string;
        quoteText: string;
        quoteAuthor: string;
        highlight?: string | null;
      };

  const step1ImageSrc = stepImages?.[0];
  const step1Video = step1ImageSrc
    ? undefined
    : variant === "ile"
      ? step1VideoSrc
      : variant === "tap" && audioEnforced
        ? STEP1_TAP_SPEAKING_VIDEO
        : variant === "scout"
          ? STEP1_ILE_GRID_PAN_VIDEO
          : undefined;

  const closingSlide: GuideSlide = {
    kind: "closing",
    title: variant === "ile" ? "" : lastStepTitle(),
    body: lastStepBody(),
    quoteText: tt("step3.quoteText"),
    quoteAuthor: tt("step3.quoteAuthor"),
    highlight: guideCopyOptional("step3.highlight"),
  };
  const steps: GuideSlide[] =
    variant === "ile" || variant === "scout" || omitIntroSlide
      ? [closingSlide]
      : [
          {
            kind: "visual",
            title: tt("step1.title"),
            body: guideCopy("step1.body"),
            imageAlt: tt("step1.imageAlt"),
            imageSrc: step1ImageSrc,
            videoSrc: step1Video,
            highlight: guideCopyOptional("step1.highlight"),
          },
          closingSlide,
        ];

  const slideCount = steps.length;
  const lastSlideIndex = slideCount - 1;
  const isLastStep = step === lastSlideIndex;
  const startLabel = isStarting ? tt("step3.starting") : tt("step3.start");
  const isFloating = presentation === "floating";
  const headingTitle =
    variant === "ile"
      ? insightCount === 1
        ? tt("titleOne")
        : tt("title", { count: insightCount })
      : tt("title");

  const guide = (
    <div
      className={`flex min-h-0 flex-col ${
        isFloating
          ? `max-h-[min(100%,46rem)] ${variant === "ile" ? "" : "min-h-[34rem] "}w-full max-w-lg overflow-hidden rounded-none border border-white/10 bg-black/55 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl`
          : variant === "scout"
            ? `w-full ${className}`
            : `h-full w-full flex-1 ${className}`
      }`}
    >
      <div
        className={`shrink-0 px-5 py-4 sm:px-6 ${
          isFloating ? "border-b border-white/10" : "border-b border-neutral-800/70"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500">
              {tt("kicker")}
            </p>
            <h3 className="mt-1 text-sm font-medium text-neutral-100">{headingTitle}</h3>
          </div>
          {slideCount > 1 ? (
            <div className="flex items-center gap-1.5" aria-label={tt("progressLabel")}>
              {Array.from({ length: slideCount }, (_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setStep(index)}
                  aria-label={tt("goToStep", { step: index + 1 })}
                  aria-current={step === index ? "step" : undefined}
                  className={`h-1.5 rounded-full transition-all ${
                    step === index ? "w-6 bg-neutral-200" : "w-1.5 bg-neutral-700 hover:bg-neutral-500"
                  }`}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="relative min-h-0 overflow-y-auto">
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${step * 100}%)` }}
        >
          {steps.map((slide, index) => (
            <div
              key={index}
              className="flex h-full w-full shrink-0 flex-col overflow-y-auto px-5 py-5 pb-6 sm:px-6 sm:pb-7"
            >
              {slide.kind === "visual" ? (
                <div className="mb-4 aspect-[16/10] overflow-hidden rounded-none border border-neutral-800 bg-neutral-950">
                  <StepVisual
                    imageSrc={slide.imageSrc}
                    videoSrc={slide.videoSrc}
                    alt={slide.imageAlt}
                    placeholderLabel={tt("imagePlaceholder")}
                    isActive={step === index}
                  />
                </div>
              ) : hideStep3Quote || variant === "ile" || !slide.quoteText.trim() ? null : (
                <OnboardingQuote text={slide.quoteText} author={slide.quoteAuthor} />
              )}

              {slide.title ? (
                <h4 className="text-base font-medium text-white">{slide.title}</h4>
              ) : null}
              <p className={`text-sm leading-relaxed text-neutral-400 whitespace-pre-line ${slide.title ? "mt-2" : ""}`}>
                {slide.body}
              </p>
              {slide.highlight ? (
                <aside
                  className="mt-4 rounded-none border border-neutral-500/35 bg-neutral-800/10 px-3.5 py-3 text-sm leading-relaxed text-neutral-50/95"
                  data-onboarding-highlight
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-300/80">
                    Tip
                  </p>
                  <p className="mt-1.5 whitespace-pre-line">{slide.highlight}</p>
                </aside>
              ) : null}

              {index === lastSlideIndex && renderStep3Action ? renderStep3Action() : null}

              {index === lastSlideIndex && showStartAction && !renderStep3Action && variant !== "ile" ? (
                <div className="mt-4 shrink-0" data-onboarding-start-wrap>
                  <button
                    type="button"
                    data-onboarding-start
                    onClick={onStart}
                    disabled={isStarting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-none bg-white px-6 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-100 disabled:cursor-wait disabled:opacity-70"
                  >
                    {isStarting ? (
                      <svg className="size-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden>
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    ) : (
                      <svg className="size-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    )}
                    <span>{startLabel}</span>
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {slideCount > 1 ? (
      <div
        className={`shrink-0 flex items-center justify-between gap-3 px-5 py-4 sm:px-6 ${
          isFloating ? "border-t border-white/10" : "border-t border-neutral-800/70"
        }`}
      >
        <button
          type="button"
          onClick={() => setStep((current) => Math.max(0, current - 1))}
          disabled={step === 0}
          className="inline-flex items-center gap-1.5 rounded-none border border-neutral-800 px-3 py-2 text-xs font-medium text-neutral-300 transition hover:border-neutral-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {tt("back")}
        </button>
        <span className="font-mono text-[10px] tabular-nums text-neutral-600">
          {step + 1} / {slideCount}
        </span>
        {!isLastStep ? (
          <button
            type="button"
            onClick={() => setStep((current) => Math.min(lastSlideIndex, current + 1))}
            className="inline-flex items-center gap-1.5 rounded-none border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-100 transition hover:border-neutral-500 hover:bg-neutral-800"
          >
            {tt("next")}
            <ChevronRight className="size-4" aria-hidden />
          </button>
        ) : (
          <div className="w-[72px]" aria-hidden />
        )}
      </div>
      ) : null}
    </div>
  );

  if (isFloating) {
    return (
      <div className={`flex flex-1 items-center justify-center p-4 sm:p-6 ${className}`}>
        {guide}
      </div>
    );
  }

  // Calibrate's briefing is one short slide. Pinning it under the header
  // leaves it at the top of the column while the settings column is centered.
  if (variant === "scout") {
    return (
      <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-y-auto">
        <div className="my-auto w-full">{guide}</div>
      </div>
    );
  }

  return guide;
}