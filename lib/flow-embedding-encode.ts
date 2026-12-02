/**
 * Encode Path numbers via the private host. OpenLesson does not run the encoder.
 */

import {
  buildFlowEmbeddingRaw,
  flowEmbeddingRecordFromHost,
  recoverFlowEmbeddingRaw,
  type FlowEmbeddingRaw,
  type FlowEmbeddingRecord,
} from "@/lib/flow-embedding";
import {
  requestFlowcfgEmbeddings,
  type RequestFlowcfgEmbeddingsOptions,
} from "@/lib/flowcfg-embeddings-api";

export async function encodeFlowRaw(
  rawInput: FlowEmbeddingRaw | unknown,
  options?: RequestFlowcfgEmbeddingsOptions,
): Promise<FlowEmbeddingRecord> {
  const recovered = recoverFlowEmbeddingRaw(rawInput);
  if (!recovered) throw new Error("flowcfg embeddings: recoverable raw is required");
  const encoded = await requestFlowcfgEmbeddings(recovered, options);
  return flowEmbeddingRecordFromHost({
    raw: recovered,
    embedding: encoded.embedding,
    channel_vectors: encoded.channel_vectors,
    model: encoded.model,
  });
}

export async function encodeFlowEmbedding(
  input: Parameters<typeof buildFlowEmbeddingRaw>[0],
): Promise<FlowEmbeddingRecord> {
  return encodeFlowRaw(buildFlowEmbeddingRaw(input));
}
