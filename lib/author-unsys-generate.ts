/**
 * Author seed generation calls the embeddings host when the author has not
 * defined a tree by hand. Tests inject generateFirstLevel so they never hit
 * the network. Expanding a node is authoring by hand — the host returns a
 * complete tree, so in-app child generation is gone.
 */

import {
  generateSessionBranchFirstLevel,
  type SessionBranchGenerateContext,
} from "@/lib/session-branch-model-generate";
import { addAuthorUnsysGeneratedChildren } from "@/lib/author-unsys-model";
import {
  sessionBranchById,
  type SessionBranchModel,
} from "@/lib/session-branch-model";

export { AUTHOR_UNSYS_GENERATE_PATH } from "@/lib/author-unsys-model";

export type AuthorUnsysGenerateInput = {
  chapterTitle: string;
  chapterBrief?: string | null;
} & SessionBranchGenerateContext;

export type AuthorUnsysGenerateResult =
  | { ok: true; model: SessionBranchModel; embeddingsModelId?: string }
  | { ok: false; error: string };

export type AuthorUnsysChildDraft = {
  title: string;
  question?: string;
  territory?: string;
  observation?: string;
  edgePrice?: number;
};

export type AuthorUnsysGenerateDeps = {
  generateFirstLevel?: (
    input: AuthorUnsysGenerateInput,
  ) => Promise<AuthorUnsysGenerateResult>;
  generateChildren?: (input: AuthorUnsysGenerateInput & {
    parentTitle: string;
    parentQuestion?: string;
    parentTerritory?: string;
    siblingTitles?: string[];
    count?: number;
  }) => Promise<{ ok: true; children: AuthorUnsysChildDraft[] } | { ok: false; error: string }>;
};

export async function generateAuthorUnsysSessionField(
  input: AuthorUnsysGenerateInput,
  deps: AuthorUnsysGenerateDeps = {},
): Promise<AuthorUnsysGenerateResult> {
  const chapterTitle = String(input.chapterTitle || "").replace(/\s+/g, " ").trim();
  const chapterBrief = String(input.chapterBrief || "").replace(/\s+/g, " ").trim();
  if (!chapterTitle && !chapterBrief) {
    return { ok: false, error: "A chapter is required." };
  }
  const generateFirstLevel = deps.generateFirstLevel ?? generateSessionBranchFirstLevel;
  return generateFirstLevel({
    ...input,
    chapterTitle: chapterTitle || chapterBrief,
    chapterBrief: chapterBrief || null,
    problem: input.problem || chapterBrief || chapterTitle,
  });
}

export async function expandAuthorUnsysSessionNode(
  input: AuthorUnsysGenerateInput & {
    model: SessionBranchModel;
    parentId: string;
  },
  deps: AuthorUnsysGenerateDeps = {},
): Promise<AuthorUnsysGenerateResult> {
  const parent = sessionBranchById(input.model, input.parentId);
  if (!parent) return { ok: false, error: "A hidden state is required." };
  if (!deps.generateChildren) {
    return {
      ok: false,
      error:
        "The uncertainty-model service returns a complete tree. Add a branch by hand, or generate a new model from the problem.",
    };
  }
  const siblings = input.model.branches.filter((branch) => branch.parentId === parent.id);
  const prepared = await deps.generateChildren({
    kind: input.kind,
    chapterTitle: input.chapterTitle,
    chapterBrief: input.chapterBrief,
    problem: input.problem,
    artifacts: input.artifacts,
    files: input.files,
    fileIds: input.fileIds,
    guidance: input.guidance,
    parentTitle: parent.title,
    parentQuestion: parent.question,
    parentTerritory: parent.territory,
    siblingTitles: siblings.map((branch) => branch.title),
  });
  if (!prepared.ok) return prepared;
  return {
    ok: true,
    model: addAuthorUnsysGeneratedChildren(input.model, parent.id, prepared.children),
  };
}
