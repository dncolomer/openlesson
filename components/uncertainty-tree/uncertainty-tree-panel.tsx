"use client";

import { useEffect, useState } from "react";
import { UncertaintyTreeView } from "@/components/uncertainty-tree/uncertainty-tree-view";
import { LTI_CARD, LTI_HINT, LTI_LABEL } from "@/components/lti/lti-deep-link-chrome";
import type { SessionBranchModel } from "@/lib/session-branch-model";
import {
  UNCERTAINTY_TREE_VIEW_EMPTY,
  UNCERTAINTY_TREE_VIEW_ERROR,
  UNCERTAINTY_TREE_VIEW_HINT,
  UNCERTAINTY_TREE_VIEW_LOADING,
  UNCERTAINTY_TREE_VIEW_TITLE,
  uncertaintyTreeApiPath,
} from "@/lib/uncertainty-tree-view";

type LoadState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; model: SessionBranchModel }
  | { status: "error" };

export function UncertaintyTreePanel({
  problemId,
  handoffToken,
}: {
  problemId: string | null;
  handoffToken?: string;
}) {
  const [load, setLoad] = useState<LoadState>({ status: "idle" });
  const id = String(problemId || "").trim();
  const token = String(handoffToken || "").trim();

  useEffect(() => {
    if (!id) {
      setLoad({ status: "idle" });
      return;
    }
    let cancelled = false;
    setLoad({ status: "loading" });
    const headers: HeadersInit = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    void fetch(uncertaintyTreeApiPath(id), {
      headers,
      credentials: token ? "omit" : "same-origin",
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (cancelled) return;
        const model = payload?.model as SessionBranchModel | undefined;
        if (!response.ok || !model?.branches?.length) {
          setLoad({ status: "error" });
          return;
        }
        setLoad({ status: "ready", model });
      })
      .catch(() => {
        if (!cancelled) setLoad({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [id, token]);

  return (
    <section className={LTI_CARD} data-uncertainty-tree-panel="">
      <p className={LTI_LABEL}>{UNCERTAINTY_TREE_VIEW_TITLE}</p>
      <p className="mt-2 text-sm text-[var(--lti-muted)]">{UNCERTAINTY_TREE_VIEW_HINT}</p>
      {!id ? (
        <p className={`mt-4 ${LTI_HINT}`} data-uncertainty-tree-empty="">
          {UNCERTAINTY_TREE_VIEW_EMPTY}
        </p>
      ) : load.status === "loading" || load.status === "idle" ? (
        <p className={`mt-4 ${LTI_HINT}`} data-uncertainty-tree-loading="">
          {UNCERTAINTY_TREE_VIEW_LOADING}
        </p>
      ) : load.status === "error" ? (
        <p className="mt-4 text-sm text-[var(--lti-danger)]" data-uncertainty-tree-error="">
          {UNCERTAINTY_TREE_VIEW_ERROR}
        </p>
      ) : (
        <div className="mt-4">
          <UncertaintyTreeView model={load.model} />
        </div>
      )}
    </section>
  );
}
