"use client";

import { useCallback, useRef, useState, type KeyboardEvent, type ReactNode, type TouchEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { EmbeddingsDeckSlide } from "@/lib/marketing/embeddings-deck";

const SWIPE_PX = 40;

export function EmbeddingsDeckViewer({
  slides,
  pdfHref,
  children,
  className,
}: {
  slides: readonly EmbeddingsDeckSlide[];
  pdfHref: string;
  children?: ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const total = slides.length;
  const current = slides[index];

  const go = useCallback(
    (next: number) => {
      if (total === 0) return;
      setIndex(Math.min(total - 1, Math.max(0, next)));
    },
    [total],
  );

  if (!current) return null;

  const canPrev = index > 0;
  const canNext = index < total - 1;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(index + 1);
    }
  }

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStartX.current;
    touchStartX.current = null;
    const end = event.changedTouches[0]?.clientX;
    if (start == null || end == null) return;
    const dx = end - start;
    if (dx > SWIPE_PX) go(index - 1);
    else if (dx < -SWIPE_PX) go(index + 1);
  }

  return (
    <div
      className={`grid bg-[#0a0c10] outline-none focus-visible:ring-1 focus-visible:ring-[#7fa6d6]/45 lg:grid-cols-2 ${className ?? ""}`}
      data-embeddings-deck
      tabIndex={0}
      role="region"
      aria-label={t("useCasesPage.embeddingsDeckLabel")}
      onKeyDown={onKeyDown}
    >
      {children}
      <div
        className="relative aspect-video w-full overflow-hidden bg-[#0a0c10]"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        data-embeddings-deck-stage
      >
        {slides.map((slide, slideIndex) => {
          const active = slideIndex === index;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              width={1600}
              height={900}
              loading={slideIndex === 0 ? "eager" : "lazy"}
              decoding="async"
              className={`absolute inset-0 h-full w-full object-contain ${active ? "opacity-100" : "pointer-events-none opacity-0"}`}
              aria-hidden={!active}
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[#e8eaee]/10 px-3 py-2 lg:col-span-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => go(index - 1)}
            disabled={!canPrev}
            aria-label={t("useCasesPage.previousSlide")}
            className="inline-flex h-8 w-8 items-center justify-center border border-[#e8eaee]/22 bg-[#12151b] text-[#e8eaee] transition hover:border-[#9bbbe2] hover:text-[#9bbbe2] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft size={16} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={!canNext}
            aria-label={t("useCasesPage.nextSlide")}
            className="inline-flex h-8 w-8 items-center justify-center border border-[#e8eaee]/22 bg-[#12151b] text-[#e8eaee] transition hover:border-[#9bbbe2] hover:text-[#9bbbe2] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight size={16} aria-hidden />
          </button>
        </div>
        <p
          className="font-mono text-[11px] tabular-nums tracking-[0.08em] text-[#9aa3b0]"
          aria-live="polite"
          data-embeddings-deck-page
        >
          {t("useCasesPage.slidePage", { current: index + 1, total })}
        </p>
        <a
          href={pdfHref}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[11px] text-[#9aa3b0] underline decoration-neutral-500/40 underline-offset-4 transition hover:text-[#7fa6d6] hover:decoration-[#7fa6d6]"
          data-embeddings-deck-download
        >
          {t("useCasesPage.downloadPdf")}
        </a>
      </div>
    </div>
  );
}
