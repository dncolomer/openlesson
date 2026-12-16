/**
 * Present the embeddings-host uncertainty tree for professor display.
 * GET only. The service owns the tree; the app never authors or POSTs it.
 */

import { studentSessionModelFromAuthorSeed } from "@/lib/author-unsys-model";
import type { FlowcfgProblemUncertaintyTree } from "@/lib/flowcfg-embeddings-api";
import {
  hydrateSessionBranchModel,
  type SessionBranchModel,
} from "@/lib/session-branch-model";

export const UNCERTAINTY_TREE_VIEW_TITLE = "Uncertainty tree";
export const UNCERTAINTY_TREE_VIEW_HINT =
  "Generated from the reference. You can view it here. It cannot be edited.";
export const UNCERTAINTY_TREE_VIEW_EMPTY =
  "Ready catalog problems already have a tree you can view. For a new activity, the tree is generated from the reference after you add it.";
export const UNCERTAINTY_TREE_VIEW_LOADING = "Loading the uncertainty tree…";
export const UNCERTAINTY_TREE_VIEW_ERROR = "The uncertainty tree could not be loaded.";
export const UNCERTAINTY_TREE_DETAIL_HINT = "Select a node to read its full text.";
export const UNCERTAINTY_TREE_DETAIL_CLOSE = "Close";
export const UNCERTAINTY_TREE_DETAIL_QUESTION = "Question";
export const UNCERTAINTY_TREE_DETAIL_OBSERVATION = "Observation";

export type UncertaintyTreeView = {
  problemId: string;
  treeId: string;
  model: SessionBranchModel;
};

export function uncertaintyTreeApiPath(problemId: string): string {
  const id = String(problemId || "").trim();
  return `/api/lti/catalog/problems/${encodeURIComponent(id)}/uncertainty-tree`;
}

export function modelFromHostUncertaintyTree(raw: unknown): SessionBranchModel | null {
  const direct = hydrateSessionBranchModel(raw);
  if (direct?.branches.length) return direct;
  const seeded = studentSessionModelFromAuthorSeed(raw);
  if (seeded?.branches.length) return seeded;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const nested = (raw as { model?: unknown }).model;
  const fromNested = hydrateSessionBranchModel(nested) ?? studentSessionModelFromAuthorSeed(nested);
  return fromNested?.branches.length ? fromNested : null;
}

export function presentUncertaintyTreeView(
  tree: FlowcfgProblemUncertaintyTree,
): UncertaintyTreeView | null {
  const problemId = String(tree.problem_id || "").trim();
  const treeId = String(tree.id || "").trim();
  const model = modelFromHostUncertaintyTree(tree.tree);
  if (!problemId || !treeId || !model) return null;
  return { problemId, treeId, model };
}
