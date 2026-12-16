"use client";

import { useMemo, useState } from "react";
import {
  UncertaintyTreeDetail,
  UncertaintyTreeDetailHint,
  UncertaintyTreeFlow,
} from "@/components/uncertainty-tree/uncertainty-tree-flow";
import type { SessionBranchModel } from "@/lib/session-branch-model";

/**
 * Professor view of the service-generated tree. Pan, zoom, and inspect only.
 * Nodes are not draggable and nothing is saved.
 */
export function UncertaintyTreeView({ model }: { model: SessionBranchModel }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useMemo(
    () => model.branches.find((branch) => branch.id === selectedId) ?? null,
    [model.branches, selectedId],
  );

  return (
    <div
      className="flex min-h-[30rem] h-[min(74vh,40rem)] w-full overflow-hidden border border-[var(--lti-border,var(--kr-border))] bg-[var(--lti-input-bg,var(--kr-bg))]"
      data-uncertainty-tree-view=""
      data-uncertainty-tree-readonly=""
      data-uncertainty-tree-flow=""
    >
      <div className="relative h-full min-h-0 min-w-0 flex-1">
        <UncertaintyTreeFlow model={model} selectedId={selectedId} onSelect={setSelectedId} />
        {selected ? null : <UncertaintyTreeDetailHint />}
      </div>
      {selected ? (
        <UncertaintyTreeDetail branch={selected} onClose={() => setSelectedId(null)} />
      ) : null}
    </div>
  );
}
