"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Play, X } from "lucide-react";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import {
  youtubeThumbnailUrl,
  type UseCaseVideoItem,
} from "@/lib/marketing/use-cases";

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
      <div className={`${MARKETING_SHELL} border-t border-[#111317]/14 py-10 sm:py-12`}>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <section
              key={item.id}
              id={item.id}
              data-use-case={item.id}
              aria-labelledby={`use-case-${item.id}-heading`}
              className="arch-plate flex flex-col overflow-hidden transition hover:border-[#1b4fd8]/55"
            >
              <div className="flex items-center justify-between border-b border-[#111317]/14 bg-[#faf9f6] px-4 py-2">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#1b4fd8]">
                  {String(index + 1).padStart(2, "0")} · {item.eyebrow}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6c717c]">
                  {item.hint}
                </span>
              </div>

              <button
                type="button"
                onClick={() => openCard(item.id)}
                className="group relative aspect-video w-full overflow-hidden border-b border-[#111317]/14 bg-[#111317] text-left"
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
                <span className="absolute inset-0 flex items-center justify-center bg-[#111317]/20 transition group-hover:bg-[#111317]/10">
                  <span className="flex h-12 w-12 items-center justify-center border border-white/80 bg-[#111317]/90 text-white shadow-lg transition group-hover:scale-105 group-hover:border-[#1b4fd8] group-hover:bg-[#1b4fd8]">
                    <Play size={18} fill="currentColor" className="ml-0.5" />
                  </span>
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <h2
                    id={`use-case-${item.id}-heading`}
                    className="text-xl font-medium leading-snug tracking-[-0.02em] text-[#111317]"
                  >
                    <button
                      type="button"
                      onClick={() => openCard(item.id)}
                      className="text-left transition hover:text-[#1b4fd8]"
                    >
                      {item.title}
                    </button>
                  </h2>
                  <p className="mt-2.5 text-sm leading-[1.65] text-[#4a4e57]">{item.summary}</p>
                </div>

                <div className="mt-5 border-t border-[#111317]/12 pt-3.5">
                  <button
                    type="button"
                    onClick={() => openCard(item.id)}
                    className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#111317] underline decoration-[#111317]/30 underline-offset-4 transition hover:text-[#1b4fd8] hover:decoration-[#1b4fd8]"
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
              className="fixed inset-0 z-[300] flex items-start justify-center overflow-y-auto bg-[#111317]/75 p-4 backdrop-blur-sm sm:items-center sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              data-use-case-player
              onClick={() => setOpenId(null)}
            >
              <div
                className="arch-plate relative my-4 w-full max-w-4xl overflow-hidden bg-[#faf9f6] text-[#111317] shadow-2xl"
                data-use-case-video
                data-console-media
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[#111317]/15 bg-[#f5f3ee] p-4 sm:p-6">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b4fd8]">
                      {openItem.eyebrow} · {openItem.hint}
                    </p>
                    <h2
                      id={titleId}
                      className="mt-1.5 text-xl font-medium tracking-[-0.02em] text-[#111317] sm:text-2xl"
                    >
                      {openItem.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenId(null)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#111317]/20 bg-[#faf9f6] text-[#111317] transition hover:border-[#1b4fd8] hover:text-[#1b4fd8]"
                    aria-label="Close video"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="border-b border-[#111317]/15 bg-[#07111f]">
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

                <div className="p-5 sm:p-6">
                  <p className="text-sm leading-relaxed text-[#4a4e57] sm:text-base">
                    {openItem.summary}
                  </p>
                  <div className="mt-5 grid gap-5 border-t border-[#111317]/14 pt-5 sm:grid-cols-2">
                    {openItem.details.map((detail) => (
                      <div key={detail.label}>
                        <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1b4fd8]">
                          {detail.label}
                        </h3>
                        <p className="mt-2 text-sm leading-[1.65] text-[#4a4e57]">{detail.body}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex justify-end border-t border-[#111317]/12 pt-4">
                    <a
                      href={openItem.videoWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#4a4e57] transition hover:text-[#1b4fd8]"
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
