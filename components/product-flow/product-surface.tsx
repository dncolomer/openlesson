"use client";

import type { ReactNode } from "react";

export function ProductSurface({
  label,
  children,
}: {
  label: string;
  activeTab?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-console-frame=""
      data-product-flow-surface=""
      className="relative min-h-screen border border-white/40 bg-[#0e1c2c] text-white"
    >
      <div className="relative z-[2] min-h-screen">
        <h1 className="sr-only">{label}</h1>
        <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
