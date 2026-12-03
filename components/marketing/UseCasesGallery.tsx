"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Play, X } from "lucide-react";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { useI18n } from "@/lib/i18n";
import {
  youtubeThumbnailUrl,
  type UseCaseVideoItem,
} from "@/lib/marketing/use-cases";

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
  return (
    <div
      className={`flex flex-col gap-2 ${className ?? ""}`}
      data-use-case-pdfs
    >
      <a
        href={item.caseStudyPdf}
        target="_blank"
        rel="noopener noreferrer"
        className={PDF_LINK_CLASS}
      >
        {t("useCasesPage.sampleCaseStudyPdf")}
      </a>
      <a
        href={item.deckPdf}
        target="_blank"
        rel="noopener noreferrer"
        className={PDF_LINK_CLASS}
      >
        {t("useCasesPage.slideDeckPdf")}
      </a>
    </div>
  );
}

export function UseCasesGallery({ items }: { items: readonly UseCaseVideoItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const openItem = items.find((item) => item.id === openId) ?? null;

  useEffect(() => {
    setMounted(true);
    const applyHash = () => {
      const id = window.location.hash.replace(/^#/, "");
      setOpenId(items.some((item) => item.id === id) ? id : null);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [items]);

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
      <div className={`${MARKETING_SHELL} border-t border-[#bad2f5]/14 py-10 sm:py-12`}>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <section
              key={item.id}
              id={item.id}
              data-use-case={item.id}
              aria-labelledby={`use-case-${item.id}-heading`}
              className="arch-plate flex flex-col overflow-hidden transition hover:border-[#5eb1ff]/55"
            >
              <div className="flex items-center justify-between border-b border-[#bad2f5]/14 bg-[#0b1424] px-4 py-2">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#5eb1ff]">
                  {String(index + 1).padStart(2, "0")} · {item.eyebrow}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7e91ac]">
                  {item.hint}
                </span>
              </div>

              <button
                type="button"
                onClick={() => openCard(item.id)}
                className="group relative aspect-video w-full overflow-hidden border-b border-[#bad2f5]/14 bg-[#041124] text-left"
                data-use-case-thumb
                aria-label={`Watch ${item.videoTitle}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={youtubeThumbnailUrl(item.videoId)}
                  alt=""
                  width={480}
                  height={360}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] group-hover:opacity-90"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-[#041124]/30 transition group-hover:bg-[#041124]/15">
                  <span className="flex h-12 w-12 items-center justify-center border border-[#eef2f8]/80 bg-[#070d18]/90 text-[#eef2f8] shadow-lg transition group-hover:scale-105 group-hover:border-[#5eb1ff] group-hover:bg-[#5eb1ff] group-hover:text-[#041124]">
                    <Play size={18} fill="currentColor" className="ml-0.5" />
                  </span>
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <UseCasePdfLinks
                    item={item}
                    className="mb-4 border-b border-neutral-700/50 pb-3.5"
                  />
                  <h2
                    id={`use-case-${item.id}-heading`}
                    className="text-xl font-medium leading-snug tracking-[-0.02em] text-[#eef2f8]"
                  >
                    <button
                      type="button"
                      onClick={() => openCard(item.id)}
                      className="text-left transition hover:text-[#5eb1ff]"
                    >
                      {item.title}
                    </button>
                  </h2>
                  <p className="mt-2.5 text-sm leading-[1.65] text-[#a9b7cc]">{item.summary}</p>
                </div>

                <div className="mt-5 border-t border-[#bad2f5]/12 pt-3.5">
                  <button
                    type="button"
                    onClick={() => openCard(item.id)}
                    className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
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
                className="arch-plate relative my-4 w-full max-w-4xl overflow-hidden bg-[#0b1424] text-[#eef2f8] shadow-2xl"
                data-use-case-video
                data-console-media
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[#bad2f5]/14 bg-[#070d18] p-4 sm:p-6">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5eb1ff]">
                      {openItem.eyebrow} · {openItem.hint}
                    </p>
                    <h2
                      id={titleId}
                      className="mt-1.5 text-xl font-medium tracking-[-0.02em] text-[#eef2f8] sm:text-2xl"
                    >
                      {openItem.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenId(null)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#bad2f5]/22 bg-[#0b1424] text-[#eef2f8] transition hover:border-[#5eb1ff] hover:text-[#5eb1ff]"
                    aria-label="Close video"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="border-b border-[#bad2f5]/14 bg-[#041124]">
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

                <div className="border-b border-neutral-700/50 px-5 py-4 sm:px-6">
                  <UseCasePdfLinks item={openItem} />
                </div>

                <div className="p-5 sm:p-6">
                  <p className="text-sm leading-relaxed text-[#a9b7cc] sm:text-base">
                    {openItem.summary}
                  </p>
                  <div className="mt-5 grid gap-5 border-t border-[#bad2f5]/14 pt-5 sm:grid-cols-2">
                    {openItem.details.map((detail) => (
                      <div key={detail.label}>
                        <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5eb1ff]">
                          {detail.label}
                        </h3>
                        <p className="mt-2 text-sm leading-[1.65] text-[#a9b7cc]">{detail.body}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex justify-end border-t border-[#bad2f5]/12 pt-4">
                    <a
                      href={openItem.videoWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#a9b7cc] transition hover:text-[#5eb1ff]"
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
