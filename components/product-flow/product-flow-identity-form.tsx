"use client";

import type { FormEvent } from "react";
import { PROTOCOL_LABEL } from "@/lib/product-flow";

export function ProductFlowIdentityForm({
  identity,
  onIdentityChange,
  error,
  busy,
  onSubmit,
  lti = false,
}: {
  identity: string;
  onIdentityChange: (value: string) => void;
  error: string;
  busy: boolean;
  onSubmit: (event: FormEvent) => void;
  lti?: boolean;
}) {
  return (
    <main
      className={lti ? "min-h-screen" : "min-h-screen bg-[#0b0b0b] text-white"}
      data-verification-public-entry=""
    >
      <form
        onSubmit={onSubmit}
        className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-6"
        data-verification-identity=""
      >
        <p
          className={
            lti
              ? "font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lti-subtle)]"
              : "font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400"
          }
        >
          {PROTOCOL_LABEL}
        </p>
        <h1 className="font-serif text-2xl">Identify yourself</h1>
        <p className={lti ? "text-sm text-[var(--lti-muted)]" : "text-sm text-neutral-400"}>
          Enter an identity for this protocol. You can run it again with the same identity.
        </p>
        <input
          value={identity}
          onChange={(event) => onIdentityChange(event.target.value)}
          data-verification-identity-input=""
          className={
            lti
              ? "lti-field px-3 py-2 text-sm"
              : "border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm"
          }
          placeholder="Identity"
          autoComplete="off"
        />
        {error ? (
          <p className={lti ? "text-sm text-[var(--lti-danger)]" : "text-sm text-red-300"}>{error}</p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className={
            lti
              ? "lti-btn px-3 py-2 text-sm font-medium disabled:opacity-40"
              : "bg-white px-3 py-2 text-sm font-medium text-black disabled:opacity-40"
          }
        >
          Continue
        </button>
      </form>
    </main>
  );
}
