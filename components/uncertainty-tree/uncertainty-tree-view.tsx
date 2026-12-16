"use client";

import { useState } from "react";
import { ProtocolUnsysSeedGraph } from "@/components/ProtocolUnsysSeedGraph";
import type { SessionBranchModel } from "@/lib/session-branch-model";

/**
 * Professor view of the service-generated tree. Pan and zoom only.
 * Nodes are not draggable and nothing is saved.
 */
export function UncertaintyTreeView({ model }: { model: SessionBranchModel }) {
  const [focusId, setFocusId] = useState(model.focusId || model.rootId);
  return (
    <div
      className="relative h-72 w-full overflow-hidden border border-[var(--lti-border)] bg-[var(--lti-input-bg)]"
      data-uncertainty-tree-view=""
      data-uncertainty-tree-readonly=""
    >
      <ProtocolUnsysSeedGraph
        model={model}
        focusId={focusId}
        draggableNodes={false}
        onSelect={setFocusId}
      />
    </div>
  );
}
