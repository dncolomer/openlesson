"use client";

import type { FormEvent } from "react";
import { LaunchReturnButton } from "@/components/launch/launch-return-button";
import { PROTOCOL_LABEL } from "@/lib/product-flow";

export function ProductFlowIdentityForm({
  identity,
  onIdentityChange,
  error,
  busy,
  onSubmit,
}: {
  identity: string;
  onIdentityChange: (value: string) => void;
  error: string;
  busy: boolean;
  onSubmit: (event: FormEvent) => void;
  lti?: boolean;
}) {
  return (
    <main className="min-h-screen bg-[var(--lti-bg)] text-[var(--lti-fg)]" data-verification-public-entry="">
      <form
        onSubmit={onSubmit}
        className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-6"
        data-verification-identity=""
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lti-subtle)]">
          {PROTOCOL_LABEL}
        </p>
        <h1 className="font-serif text-2xl">Identify yourself</h1>
        <p className="text-sm text-[var(--lti-muted)]">
          Enter an identity for this protocol. You can run it again with the same identity.
        </p>
        <input
          value={identity}
          onChange={(event) => onIdentityChange(event.target.value)}
          data-verification-identity-input=""
          className="lti-field px-3 py-2 text-sm"
          placeholder="Identity"
          autoComplete="off"
        />
        {error ? <p className="text-sm text-[var(--lti-danger)]">{error}</p> : null}
        <button type="submit" disabled={busy} className="lti-btn px-3 py-2 text-sm font-medium disabled:opacity-40">
          Continue
        </button>
        <LaunchReturnButton
          mode="leave"
          className="lti-btn-secondary px-3 py-2 text-sm font-medium"
        />
      </form>
    </main>
  );
}
