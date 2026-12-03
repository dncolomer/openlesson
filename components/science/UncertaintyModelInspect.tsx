"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { ArchitecturalPlate } from "@/components/marketing/MarketingChrome";
import { SCIENCE_HUB_COPY } from "@/lib/science/hub";
import { UNCERTAINTY_MODEL_EXAMPLE } from "@/lib/science/uncertainty-model-example";

export function UncertaintyModelInspect() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const copy = UNCERTAINTY_MODEL_EXAMPLE;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    window.setTimeout(() => closeRef.current?.focus(), 0);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      previousFocus?.focus();
    };
  }, [open]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7fa6d6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0c10]"
        aria-haspopup="dialog"
        aria-expanded={open}
        data-uncertainty-model-open=""
      >
        <ArchitecturalPlate
          label={`02 · ${SCIENCE_HUB_COPY.unsysEyebrow}`}
          src={SCIENCE_HUB_COPY.unsysImageSrc}
          alt={SCIENCE_HUB_COPY.unsysImageAlt}
          aspectClass="aspect-video"
          fit="contain"
          darkMat
          unoptimized
          sizes="(max-width: 1024px) 100vw, 60vw"
        />
        <span className="mt-2 inline-flex font-mono text-[10px] uppercase tracking-[0.16em] text-[#7fa6d6] underline decoration-[#e8eaee]/25 underline-offset-4 transition group-hover:text-[#9bbbe2] group-hover:decoration-[#9bbbe2]">
          {copy.openLabel}
        </span>
      </button>

      {mounted && open
        ? createPortal(
            <div
              className="fixed inset-0 z-[300] flex items-start justify-center overflow-y-auto bg-[#0a0c10]/86 p-4 backdrop-blur-sm sm:items-center sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              data-uncertainty-model-inspect=""
              onClick={() => setOpen(false)}
            >
              <div
                className="arch-plate relative my-4 w-full max-w-3xl overflow-hidden bg-[#12151b] text-[#e8eaee] shadow-2xl"
                tabIndex={-1}
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[#e8eaee]/10 bg-[#0a0c10] p-4 sm:p-6">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7fa6d6]">
                      {copy.eyebrow}
                    </p>
                    <h2
                      id={titleId}
                      className="mt-1.5 text-xl font-medium tracking-[-0.02em] text-[#e8eaee] sm:text-2xl"
                    >
                      {copy.title}
                    </h2>
                  </div>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#e8eaee]/22 bg-[#12151b] text-[#e8eaee] transition hover:border-[#9bbbe2] hover:text-[#9bbbe2]"
                    aria-label={copy.closeLabel}
                    data-uncertainty-model-close=""
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="max-h-[min(70vh,40rem)] overflow-y-auto p-5 sm:p-6">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7fa6d6]">
                    {copy.problemEyebrow} · {copy.problemTitle}
                  </p>
                  <p className="mt-3 text-[15px] leading-[1.68] text-[#e8eaee] sm:text-base">
                    {copy.problem}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#7a838f]">{copy.problemNote}</p>

                  <section className="mt-8 border-t border-[#e8eaee]/10 pt-6" aria-labelledby="unsys-explored-heading">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7fa6d6]">
                      {copy.exploredEyebrow}
                    </p>
                    <h3 id="unsys-explored-heading" className="mt-1.5 text-lg font-medium text-[#e8eaee]">
                      {copy.exploredLead}
                    </h3>
                    <ol className="mt-4 space-y-4">
                      {copy.explored.map((step) => (
                        <li key={step.n} className="border border-[#e8eaee]/10 bg-[#0a0c10] p-4">
                          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7fa6d6]">
                            {step.n} · {step.kicker}
                          </p>
                          <h4 className="mt-1.5 text-base font-medium text-[#e8eaee]">{step.title}</h4>
                          <p className="mt-2 text-sm leading-[1.65] text-[#9aa3b0]">{step.body}</p>
                        </li>
                      ))}
                    </ol>
                  </section>

                  <section className="mt-8 border-t border-[#e8eaee]/10 pt-6" aria-labelledby="unsys-set-aside-heading">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7a838f]">
                      {copy.setAsideEyebrow}
                    </p>
                    <h3 id="unsys-set-aside-heading" className="mt-1.5 text-lg font-medium text-[#e8eaee]">
                      {copy.setAsideLead}
                    </h3>
                    <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                      {copy.setAside.map((item) => (
                        <li key={item.title} className="border border-dashed border-[#e8eaee]/16 p-4">
                          <h4 className="text-base font-medium text-[#e8eaee]">{item.title}</h4>
                          <p className="mt-2 text-sm leading-[1.65] text-[#9aa3b0]">{item.body}</p>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="mt-8 border-t border-[#e8eaee]/10 pt-6" aria-labelledby="unsys-unexplored-heading">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7a838f]">
                      {copy.unexploredEyebrow}
                    </p>
                    <h3 id="unsys-unexplored-heading" className="mt-1.5 text-lg font-medium text-[#e8eaee]">
                      {copy.unexploredLead}
                    </h3>
                    <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                      {copy.unexplored.map((item) => (
                        <li key={item.title} className="border border-[#e8eaee]/8 bg-[#12151b] p-4">
                          <h4 className="text-base font-medium text-[#e8eaee]">{item.title}</h4>
                          <p className="mt-2 text-sm leading-[1.65] text-[#9aa3b0]">{item.body}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
