"use client";

import { useCallback, useEffect, useState } from "react";

function fileToPayload(file: File): Promise<{ data: string; mimeType: string; fileName: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the image"));
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.slice(result.indexOf(",") + 1) : result;
      resolve({ data: base64, mimeType: file.type || "image/png", fileName: file.name });
    };
    reader.readAsDataURL(file);
  });
}

export function OrganizationBrandingSettings({
  endpoint = "/api/lti/account",
}: {
  endpoint?: string;
}) {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const response = await fetch(endpoint, { cache: "no-store" });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(payload?.error?.message || "Could not load branding");
      return;
    }
    setLogoUrl(typeof payload.organization?.logo_url === "string" ? payload.organization.logo_url : null);
    setError("");
  }, [endpoint]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function onFile(file: File | null) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const logo = await fileToPayload(file);
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ logo }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload?.error?.message || "Could not save the logo");
        return;
      }
      setLogoUrl(typeof payload.organization?.logo_url === "string" ? payload.organization.logo_url : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the logo");
    } finally {
      setBusy(false);
    }
  }

  async function onClear() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ logo_url: null }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload?.error?.message || "Could not remove the logo");
        return;
      }
      setLogoUrl(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section data-org-branding-settings="" className="flex flex-col gap-3">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--lti-subtle,#71717a)]">
          Branding
        </p>
        <h2 className="mt-1 font-serif text-lg">Canvas logo</h2>
        <p className="mt-1 text-sm text-[var(--lti-muted,#52525b)]">
          One image at the top of the canvas. Use a transparent PNG or SVG that reads on both light and
          dark. Each person using the canvas chooses light or dark.
        </p>
      </div>
      {logoUrl ? (
        <div className="flex flex-wrap gap-3" data-org-branding-preview="">
          <div
            className="flex h-16 min-w-[9rem] items-center justify-center bg-[#f7f7f8] px-3"
            data-org-branding-preview-light=""
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoUrl} alt="" className="h-10 w-auto max-w-[10rem] object-contain" />
          </div>
          <div
            className="flex h-16 min-w-[9rem] items-center justify-center bg-[#111113] px-3"
            data-org-branding-preview-dark=""
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoUrl} alt="" className="h-10 w-auto max-w-[10rem] object-contain" />
          </div>
        </div>
      ) : (
        <p className="text-sm text-[var(--lti-muted,#52525b)]" data-org-branding-empty="">
          No logo yet.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="lti-btn inline-flex h-10 cursor-pointer items-center px-4 text-sm">
          {busy ? "Saving" : logoUrl ? "Replace logo" : "Upload logo"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            className="sr-only"
            disabled={busy}
            data-org-branding-upload=""
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              event.target.value = "";
              void onFile(file);
            }}
          />
        </label>
        {logoUrl ? (
          <button
            type="button"
            className="lti-btn-secondary inline-flex h-10 items-center px-4 text-sm"
            disabled={busy}
            data-org-branding-clear=""
            onClick={() => void onClear()}
          >
            Remove
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="text-sm text-[var(--lti-danger,#b91c1c)]" data-org-branding-error="">
          {error}
        </p>
      ) : null}
    </section>
  );
}
