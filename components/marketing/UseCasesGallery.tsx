"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Play, X } from "lucide-react";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { useI18n } from "@/lib/i18n";
import { UseCaseDeckViewer } from "@/components/marketing/UseCaseDeckViewer";
import {
  USE_CASES_COPY,
  youtubeThumbnailUrl,
  type UseCaseVideoItem,
} from "@/lib/marketing/use-cases";

const EMPTY_FEATURED: readonly UseCaseVideoItem[] = [];

const PDF_LINK_CLASS =
  "font-mono text-[11px] text-[#9aa3b0] underline decoration-neutral-500/40 underline-offset-4 transition hover:text-[#7fa6d6] hover:decoration-[#7fa6d6]";

function UseCasePdfLinks({
  item,
  className,
}: {
  item: UseCaseVideoItem;
  className?: string;
}) {
  const { t } = useI18n();
  if (!item.onePagerPdf && !item.caseStudyPdf && !item.deckPdf) return null;
  return (
    <div
      className={`flex flex-col gap-2 ${className ?? ""}`}
      data-use-case-pdfs
    >
      {item.onePagerPdf && (
        <a
          href={item.onePagerPdf}
          target="_blank"
          rel="noopener noreferrer"
          className={PDF_LINK_CLASS}
        >
          {t("useCasesPage.onePagerPdf")}
        </a>
      )}
      {item.caseStudyPdf && (
        <a
          href={item.caseStudyPdf}
          target="_blank"
          rel="noopener noreferrer"
          className={PDF_LINK_CLASS}
        >
          {t("useCasesPage.sampleCaseStudyPdf")}
        </a>
      )}
      {item.deckPdf && (
        <a
          href={item.deckPdf}
          target="_blank"
          rel="noopener noreferrer"
          className={PDF_LINK_CLASS}
        >
          {t("useCasesPage.slideDeckPdf")}
        </a>
      )}
    </div>
  );
}

function useCaseThumbSrc(item: UseCaseVideoItem): string {
  return item.thumbnailSrc ?? youtubeThumbnailUrl(item.videoId);
}

function UseCaseThumbButton({
  item,
  onOpen,
  className,
}: {
  item: UseCaseVideoItem;
  onOpen: (id: string) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item.id)}
      className={`group relative aspect-video w-full overflow-hidden border-b border-[#e8eaee]/10 bg-[#0a0c10] text-left ${className ?? ""}`}
      data-use-case-thumb
      aria-label={`Watch ${item.videoTitle}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={useCaseThumbSrc(item)}
        alt=""
        width={480}
        height={360}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] group-hover:opacity-90"
      />
      <span className="absolute inset-0 flex items-center justify-center bg-[#0a0c10]/30 transition group-hover:bg-[#0a0c10]/15">
        <span className="flex h-12 w-12 items-center justify-center border border-[#e8eaee]/80 bg-[#0a0c10]/90 text-[#e8eaee] shadow-lg transition group-hover:scale-105 group-hover:border-[#9bbbe2] group-hover:bg-[#9bbbe2] group-hover:text-[#0a0c10]">
          <Play size={18} fill="currentColor" className="ml-0.5" />
        </span>
      </span>
    </button>
  );
}

function FeaturedUseCaseCard({
  item,
  onOpen,
}: {
  item: UseCaseVideoItem;
  onOpen: (id: string) => void;
}) {
  const { t } = useI18n();
  const showDeck = Boolean(item.deckSlides && item.deckPdf);
  const deckLabel =
    item.id === "professors-value-streams"
      ? t("useCasesPage.professorsDeckLabel")
      : t("useCasesPage.slideDeckPdf");
  return (
    <section
      id={item.id}
      data-use-case={item.id}
      data-use-case-featured
      aria-labelledby={`use-case-${item.id}-heading`}
      className="arch-plate mb-5 flex flex-col overflow-hidden border-[#7fa6d6]/55 bg-[#12151b] shadow-[inset_0_1px_0_rgba(127,166,214,0.18)] transition hover:border-[#9bbbe2]/70"
    >
      <div className="flex items-center justify-between border-b border-[#7fa6d6]/20 bg-[#0f141c] px-4 py-2">
        <span className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#7fa6d6]">
          <span className="border border-[#7fa6d6]/45 bg-[#7fa6d6]/10 px-1.5 py-0.5 text-[9px] tracking-[0.18em] text-[#9bbbe2]">
            {USE_CASES_COPY.featuredLabel}
          </span>
          {item.eyebrow}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7a838f]">
          {item.hint}
        </span>
      </div>

      {showDeck ? (
        <div className="border-b border-[#e8eaee]/10" data-use-case-featured-media>
          <UseCaseDeckViewer
            slides={item.deckSlides!}
            pdfHref={item.deckPdf!}
            label={deckLabel}
          >
            <UseCaseThumbButton
              item={item}
              onOpen={onOpen}
              className="border-b border-[#e8eaee]/10 lg:border-b-0 lg:border-r"
            />
          </UseCaseDeckViewer>
        </div>
      ) : (
        <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <UseCaseThumbButton
            item={item}
            onOpen={onOpen}
            className="lg:border-b-0 lg:border-r lg:border-[#e8eaee]/10"
          />
          <FeaturedUseCaseCopy item={item} onOpen={onOpen} showPdfLinks />
        </div>
      )}

      {showDeck ? <FeaturedUseCaseCopy item={item} onOpen={onOpen} /> : null}
    </section>
  );
}

function FeaturedUseCaseCopy({
  item,
  onOpen,
  showPdfLinks = false,
}: {
  item: UseCaseVideoItem;
  onOpen: (id: string) => void;
  showPdfLinks?: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col justify-between p-5 sm:p-7 lg:p-8">
      <div>
        {showPdfLinks ? (
          <UseCasePdfLinks
            item={item}
            className="mb-4 border-b border-neutral-700/50 pb-3.5"
          />
        ) : null}
        <h2
          id={`use-case-${item.id}-heading`}
          className="text-2xl font-medium leading-snug tracking-[-0.02em] text-[#e8eaee] sm:text-[1.65rem]"
        >
          <button
            type="button"
            onClick={() => onOpen(item.id)}
            className="text-left transition hover:text-[#9bbbe2]"
          >
            {item.title}
          </button>
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-[1.7] text-[#9aa3b0] sm:text-[15px]">
          {item.summary}
        </p>
      </div>

      <div className="mt-6 border-t border-[#e8eaee]/12 pt-3.5">
        <button
          type="button"
          onClick={() => onOpen(item.id)}
          className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e8eaee] underline decoration-[#e8eaee]/35 underline-offset-4 transition hover:text-[#9bbbe2] hover:decoration-[#9bbbe2]"
        >
          Open walkthrough
        </button>
      </div>
    </div>
  );
}

export function UseCasesGallery({
  featured,
  items,
}: {
  featured?: readonly UseCaseVideoItem[];
  items: readonly UseCaseVideoItem[];
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const featuredItems = featured ?? EMPTY_FEATURED;
  const allItems = useMemo(
    () => [...featuredItems, ...items],
    [featuredItems, items],
  );
  const openItem = allItems.find((item) => item.id === openId) ?? null;

  useEffect(() => {
    setMounted(true);
    const knownIds = new Set(allItems.map((item) => item.id));
    const applyHash = () => {
      const id = window.location.hash.replace(/^#/, "");
      setOpenId(knownIds.has(id) ? id : null);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [allItems]);

  useEffect(() => {
    if (!openItem) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenId(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [openItem]);

  function openCard(id: string) {
    if (window.location.hash === `#${id}`) {
      setOpenId(id);
      return;
    }
    window.location.hash = id;
  }

  return (
    <div data-use-cases-list>
      <div className={`${MARKETING_SHELL} border-t border-[#e8eaee]/10 py-10 sm:py-12`}>
        {featuredItems.map((item) => (
          <FeaturedUseCaseCard key={item.id} item={item} onOpen={openCard} />
        ))}

        <div className="grid gap-5 lg:grid-cols-3">
          {items.map((item, index) => (
            <section
              key={item.id}
              id={item.id}
              data-use-case={item.id}
              aria-labelledby={`use-case-${item.id}-heading`}
              className="arch-plate flex flex-col overflow-hidden transition hover:border-[#9bbbe2]/55"
            >
              <div className="flex items-center justify-between border-b border-[#e8eaee]/10 bg-[#12151b] px-4 py-2">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#7fa6d6]">
                  {String(index + 1).padStart(2, "0")} · {item.eyebrow}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7a838f]">
                  {item.hint}
                </span>
              </div>

              <UseCaseThumbButton item={item} onOpen={openCard} />

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <UseCasePdfLinks
                    item={item}
                    className="mb-4 border-b border-neutral-700/50 pb-3.5"
                  />
                  <h2
                    id={`use-case-${item.id}-heading`}
                    className="text-xl font-medium leading-snug tracking-[-0.02em] text-[#e8eaee]"
                  >
                    <button
                      type="button"
                      onClick={() => openCard(item.id)}
                      className="text-left transition hover:text-[#9bbbe2]"
                    >
                      {item.title}
                    </button>
                  </h2>
                  <p className="mt-2.5 text-sm leading-[1.65] text-[#9aa3b0]">{item.summary}</p>
                </div>

                <div className="mt-5 border-t border-[#e8eaee]/12 pt-3.5">
                  <button
                    type="button"
                    onClick={() => openCard(item.id)}
                    className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e8eaee] underline decoration-[#e8eaee]/35 underline-offset-4 transition hover:text-[#9bbbe2] hover:decoration-[#9bbbe2]"
                  >
                    Open walkthrough
                  </button>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>

      {mounted && openItem
        ? createPortal(
            <div
              className="fixed inset-0 z-[300] flex items-start justify-center overflow-y-auto bg-[#02060f]/82 p-4 backdrop-blur-sm sm:items-center sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              data-use-case-player
              onClick={() => setOpenId(null)}
            >
              <div
                className="arch-plate relative my-4 w-full max-w-4xl overflow-hidden bg-[#12151b] text-[#e8eaee] shadow-2xl"
                data-use-case-video
                data-console-media
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[#e8eaee]/10 bg-[#0a0c10] p-4 sm:p-6">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7fa6d6]">
                      {openItem.eyebrow} · {openItem.hint}
                    </p>
                    <h2
                      id={titleId}
                      className="mt-1.5 text-xl font-medium tracking-[-0.02em] text-[#e8eaee] sm:text-2xl"
                    >
                      {openItem.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenId(null)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#e8eaee]/22 bg-[#12151b] text-[#e8eaee] transition hover:border-[#9bbbe2] hover:text-[#9bbbe2]"
                    aria-label="Close video"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="border-b border-[#e8eaee]/10 bg-[#0a0c10]">
                  <div className="relative aspect-video w-full overflow-hidden">
                    <iframe
                      src={`${openItem.videoEmbedUrl}?autoplay=1`}
                      title={openItem.videoTitle}
                      loading="lazy"
                      className="h-full w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                </div>

                {(openItem.onePagerPdf || openItem.caseStudyPdf || openItem.deckPdf) && (
                  <div className="border-b border-neutral-700/50 px-5 py-4 sm:px-6">
                    <UseCasePdfLinks item={openItem} />
                  </div>
                )}

                <div className="p-5 sm:p-6">
                  <p className="text-sm leading-relaxed text-[#9aa3b0] sm:text-base">
                    {openItem.summary}
                  </p>
                  {openItem.details.length > 0 ? (
                    <div className="mt-5 grid gap-5 border-t border-[#e8eaee]/10 pt-5 sm:grid-cols-2">
                      {openItem.details.map((detail) => (
                        <div key={detail.label}>
                          <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7fa6d6]">
                            {detail.label}
                          </h3>
                          <p className="mt-2 text-sm leading-[1.65] text-[#9aa3b0]">{detail.body}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <div className="mt-6 flex justify-end border-t border-[#e8eaee]/12 pt-4">
                    <a
                      href={openItem.videoWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#9aa3b0] transition hover:text-[#9bbbe2]"
                    >
                      Watch on YouTube
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
