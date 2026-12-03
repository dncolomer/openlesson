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
  "text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition hover:text-white";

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
      <div className={`${MARKETING_SHELL} pt-3`}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <section
              key={item.id}
              id={item.id}
              data-use-case={item.id}
              aria-labelledby={`use-case-${item.id}-heading`}
              className="console-copy flex flex-col overflow-hidden"
            >
              <button
                type="button"
                onClick={() => openCard(item.id)}
                className="group relative aspect-video w-full overflow-hidden border-b border-zinc-800 bg-black text-left"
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
                <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/10">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black shadow-lg transition group-hover:scale-105">
                    <Play size={18} fill="currentColor" className="ml-0.5" />
                  </span>
                </span>
              </button>
              <div className="flex flex-1 flex-col p-5">
                <p className="font-mono text-[10px] uppercase tracking-[2px] text-zinc-500">
                  {String(index + 1).padStart(2, "0")} · {item.eyebrow}
                </p>
                <h2
                  id={`use-case-${item.id}-heading`}
                  className="mt-2 text-xl font-medium tracking-[-0.5px] text-white"
                >
                  <button
                    type="button"
                    onClick={() => openCard(item.id)}
                    className="text-left transition hover:text-zinc-200"
                  >
                    {item.title}
                  </button>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.summary}</p>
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
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[2px] text-zinc-500">
                  {item.hint}
                </p>
              </div>
            </section>
          ))}
        </div>
      </div>

      {mounted && openItem
        ? createPortal(
        <div
          className="fixed inset-0 z-[300] flex items-start justify-center overflow-y-auto bg-black/80 p-4 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          data-use-case-player
          onClick={() => setOpenId(null)}
        >
          <div
            className="console-copy relative my-4 w-full max-w-4xl overflow-hidden"
            data-use-case-video
            data-console-media
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800/90 p-4 sm:p-5">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[2px] text-zinc-500">
                  {openItem.eyebrow}
                </p>
                <h2
                  id={titleId}
                  className="mt-2 text-xl font-medium tracking-[-0.5px] text-white sm:text-2xl"
                >
                  {openItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenId(null)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-zinc-800 text-zinc-400 transition hover:border-zinc-600 hover:text-white"
                aria-label="Close video"
              >
                <X size={18} />
              </button>
            </div>
            <div className="border-b border-zinc-800/90 bg-black">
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
            <div className="p-4 sm:p-5">
              <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">{openItem.summary}</p>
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
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {openItem.details.map((detail) => (
                  <div key={detail.label}>
                    <h3 className="font-mono text-[10px] uppercase tracking-[2px] text-zinc-400">
                      {detail.label}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-300">{detail.body}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex justify-end">
                <a
                  href={openItem.videoWatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 transition hover:text-white"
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
