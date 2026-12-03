"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Play, X } from "lucide-react";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import {
  youtubeThumbnailUrl,
  type UseCaseVideoItem,
} from "@/lib/marketing/use-cases";

const LINK_CLASS =
  "text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 transition hover:text-[#8C4F32] hover:decoration-[#8C4F32]";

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
    <div data-use-cases-list className="border-t border-[#181715]/10 py-14 sm:py-20">
      <div className={MARKETING_SHELL}>
        <div className="grid gap-x-10 gap-y-14 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <section
              key={item.id}
              id={item.id}
              data-use-case={item.id}
              aria-labelledby={`use-case-${item.id}-heading`}
              className="flex flex-col"
            >
              <button
                type="button"
                onClick={() => openCard(item.id)}
                className="group relative aspect-video w-full overflow-hidden bg-[#181715] text-left"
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
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] group-hover:opacity-90"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-[#181715]/20 transition group-hover:bg-[#181715]/10">
                  <span className="flex h-12 w-12 items-center justify-center bg-[#FAF8F4]/95 text-[#181715] shadow-md transition group-hover:scale-105">
                    <Play size={16} fill="currentColor" className="ml-0.5" />
                  </span>
                </span>
              </button>

              <div className="flex flex-1 flex-col border-t border-[#181715]/12 pt-5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#8C4F32]">
                    {String(index + 1).padStart(2, "0")} · {item.eyebrow}
                  </p>
                  <p className="font-mono-editorial text-[10px] uppercase tracking-[0.18em] text-[#787166]">
                    {item.hint}
                  </p>
                </div>
                <h2
                  id={`use-case-${item.id}-heading`}
                  className="font-display mt-2.5 text-2xl font-normal leading-[1.15] text-[#181715]"
                >
                  <button
                    type="button"
                    onClick={() => openCard(item.id)}
                    className="text-left transition hover:text-[#8C4F32]"
                  >
                    {item.title}
                  </button>
                </h2>
                <p className="mt-2.5 text-[15px] leading-[1.65] text-[#4A4640]">{item.summary}</p>
                {item.deckHref && item.deckLabel ? (
                  <p className="mt-3 text-sm leading-relaxed">
                    <a
                      href={item.deckHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={LINK_CLASS}
                    >
                      {item.deckLabel}
                    </a>
                  </p>
                ) : null}
              </div>
            </section>
          ))}
        </div>
      </div>

      {mounted && openItem
        ? createPortal(
            <div
              className="fixed inset-0 z-[300] flex items-start justify-center overflow-y-auto bg-[#181715]/75 p-4 backdrop-blur-sm sm:items-center sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              data-use-case-player
              onClick={() => setOpenId(null)}
            >
              <div
                className="relative my-4 w-full max-w-4xl overflow-hidden border border-[#181715]/15 bg-[#FAF8F4] text-[#181715] shadow-2xl"
                data-use-case-video
                data-console-media
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[#181715]/12 p-5 sm:p-6">
                  <div className="min-w-0">
                    <p className="font-mono-editorial text-[10px] uppercase tracking-[0.22em] text-[#8C4F32]">
                      {openItem.eyebrow}
                    </p>
                    <h2
                      id={titleId}
                      className="font-display mt-1.5 text-2xl font-normal text-[#181715] sm:text-3xl"
                    >
                      {openItem.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenId(null)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#181715]/15 text-[#4A4640] transition hover:border-[#181715] hover:text-[#181715]"
                    aria-label="Close video"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="border-b border-[#181715]/12 bg-[#181715]">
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
                <div className="p-5 sm:p-7">
                  <p className="text-[15px] leading-[1.7] text-[#4A4640] sm:text-base">
                    {openItem.summary}
                  </p>
                  {openItem.deckHref && openItem.deckLabel ? (
                    <p className="mt-3 text-sm leading-relaxed">
                      <a
                        href={openItem.deckHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={LINK_CLASS}
                      >
                        {openItem.deckLabel}
                      </a>
                    </p>
                  ) : null}
                  <div className="mt-6 grid gap-6 border-t border-[#181715]/10 pt-6 sm:grid-cols-2">
                    {openItem.details.map((detail) => (
                      <div key={detail.label}>
                        <h3 className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#8C4F32]">
                          {detail.label}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#4A4640]">{detail.body}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex justify-end">
                    <a
                      href={openItem.videoWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A4640] underline decoration-[#181715]/25 underline-offset-4 transition hover:text-[#8C4F32]"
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
