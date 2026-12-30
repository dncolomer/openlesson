"use client";

import { FormEvent, useState } from "react";
import type { EmbeddingsHostKeyPublic } from "@/lib/embeddings/org-host-key";

function PublicProblemForm() {
  const [problemId, setProblemId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/catalog-problems", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problem_id: problemId, visibility: "public" }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        id?: string;
        error?: { message?: string };
      };
      if (!response.ok) throw new Error(payload.error?.message || "Could not update visibility");
      setMessage(`Marked ${payload.id || problemId} public.`);
      setProblemId("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update visibility");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-10 space-y-4 border border-[var(--kr-border)] p-4" onSubmit={onSubmit}>
      <h2 className="font-serif text-xl">Public catalog problems</h2>
      <p className="text-sm text-[var(--kr-ink-muted)]">
        Only platform admin can flag a problem public. Authors create problems as org-private.
      </p>
      <label className="block text-sm">
        Embeddings problem id
        <input
          className="mt-1 w-full border border-[var(--kr-border)] bg-[var(--kr-control-bg)] px-2 py-2"
          value={problemId}
          onChange={(event) => setProblemId(event.target.value)}
          placeholder="rprob_…"
        />
      </label>
      <button
        type="submit"
        className="border border-[var(--kr-ink)] px-4 py-2 text-sm"
        disabled={busy || !problemId}
      >
        {busy ? "Saving…" : "Mark public"}
      </button>
      {message ? <p className="text-sm text-[var(--kr-ink-muted)]">{message}</p> : null}
    </form>
  );
}

export function EmbeddingsHostKeysAdmin({
  organizations,
}: {
  organizations: EmbeddingsHostKeyPublic[];
}) {
  const [rows, setRows] = useState(organizations);
  const [organizationId, setOrganizationId] = useState(organizations[0]?.organizationId || "");
  const [secret, setSecret] = useState("");
  const [hostOrgId, setHostOrgId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/embeddings-host-keys", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization_id: organizationId,
          secret,
          embeddings_host_org_id: hostOrgId || undefined,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        organization?: EmbeddingsHostKeyPublic;
        error?: { message?: string };
      };
      if (!response.ok) {
        throw new Error(payload.error?.message || "Could not store the key");
      }
      if (payload.organization) {
        setRows((current) =>
          current.map((row) =>
            row.organizationId === payload.organization!.organizationId
              ? payload.organization!
              : row,
          ),
        );
      }
      setSecret("");
      setMessage("Stored. The secret is not shown again.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not store the key");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <p className="font-mono text-[10px] uppercase tracking-[2px] text-[var(--kr-ink-muted)]">
        Platform admin
      </p>
      <h1 className="mt-2 font-serif text-2xl">Embeddings service keys</h1>
      <p className="mt-2 text-sm text-[var(--kr-ink-muted)]">
        Mint an organization key on the embeddings service, then store it here. Calls on behalf of
        that organization use this key. The secret is sealed server-side and is never sent to the
        browser after save.
      </p>
      <form className="mt-8 space-y-4 border border-[var(--kr-border)] p-4" onSubmit={onSubmit}>
        <label className="block text-sm">
          Organization
          <select
            className="mt-1 w-full border border-[var(--kr-border)] bg-[var(--kr-control-bg)] px-2 py-2"
            value={organizationId}
            onChange={(event) => setOrganizationId(event.target.value)}
          >
            {rows.map((row) => (
              <option key={row.organizationId} value={row.organizationId}>
                {row.name} ({row.slug})
                {row.configured ? ` · …${row.lastFour}` : " · not set"}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Embeddings-service key
          <input
            type="password"
            autoComplete="off"
            className="mt-1 w-full border border-[var(--kr-border)] bg-[var(--kr-control-bg)] px-2 py-2"
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
            placeholder="emb_…"
          />
        </label>
        <label className="block text-sm">
          Embeddings-service organization id (optional)
          <input
            className="mt-1 w-full border border-[var(--kr-border)] bg-[var(--kr-control-bg)] px-2 py-2"
            value={hostOrgId}
            onChange={(event) => setHostOrgId(event.target.value)}
            placeholder="org_…"
          />
        </label>
        <button
          type="submit"
          className="border border-[var(--kr-ink)] px-4 py-2 text-sm"
          disabled={busy || !organizationId || !secret}
        >
          {busy ? "Saving…" : "Store key"}
        </button>
        {message ? <p className="text-sm text-[var(--kr-ink-muted)]">{message}</p> : null}
      </form>
      <PublicProblemForm />
      <ul className="mt-8 divide-y divide-[var(--kr-border)] border border-[var(--kr-border)]">
        {rows.map((row) => (
          <li key={row.organizationId} className="flex items-center justify-between px-3 py-2 text-sm">
            <span>
              {row.name}{" "}
              <span className="text-[var(--kr-ink-muted)]">{row.slug}</span>
            </span>
            <span className="font-mono text-xs text-[var(--kr-ink-muted)]">
              {row.configured ? `…${row.lastFour}` : "not set"}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
