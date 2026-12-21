import { z } from "zod";
import { tutoringLocales } from "@/lib/tutoring-languages";

/** Canonical spoken/tutoring locales, including BCP-47 Portuguese variants. */
export const spokenLocaleSchema = z.enum(tutoringLocales);

const sessionAccessFields = {
  privateToken: z.string().optional(),
  sessionId: z.string().nullable().optional(),
  tapSessionId: z.string().min(1, "tapSessionId is required"),
  practice: z.unknown().optional(),
  timestampMs: z.number().optional(),
};

export const canvasPowBodySchema = z
  .object({
    ...sessionAccessFields,
    tool_name: z.string().optional(),
    tool_action: z.string().optional(),
    file_name: z.string().optional(),
    mime_type: z.string().optional(),
    payload: z.string().optional(),
    data: z.string().optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough()
  .refine((v) => Boolean(v.payload || v.data), {
    message: "payload is required",
  });

export const speechPowBodySchema = z
  .object({
    ...sessionAccessFields,
    event: z.enum(["start", "stop"], { message: "event must be start or stop" }),
    segmentDurationMs: z.number().optional(),
    transcriptSnapshot: z.string().optional(),
  })
  .passthrough();

export const idlePowBodySchema = z
  .object({
    ...sessionAccessFields,
    idleDurationMs: z.number().min(0).optional(),
    hasPendingTranscription: z.boolean().optional(),
    lastActivityType: z.string().optional(),
  })
  .passthrough();

export const tracePowBodySchema = z
  .object({
    ...sessionAccessFields,
    traceType: z.enum(["system1", "system2"]),
    action: z.string().min(1),
    thoughtId: z.string().optional(),
    thoughtIds: z.array(z.string()).optional(),
    chainId: z.string().optional(),
    text: z.string().optional(),
    originalText: z.string().optional(),
    combined: z.boolean().optional(),
  })
  .passthrough();

export const claimPublicFlowBodySchema = z
  .object({
    identity: z.string().optional(),
    study_code: z.string().optional(),
    studyCode: z.string().optional(),
  })
  .passthrough()
  .refine(
    (v) =>
      Boolean(
        String(v.identity || v.study_code || v.studyCode || "")
          .trim(),
      ),
    { message: "identity is required" },
  );

export const publicFlowResultsBodySchema = z
  .object({
    identity: z.string().optional(),
    study_code: z.string().optional(),
    studyCode: z.string().optional(),
    runId: z.string().optional(),
    source: z.enum(["runner", "skill"]).optional(),
    prompt: z.string().optional(),
    questionId: z.string().nullable().optional(),
    policy: z.unknown().optional(),
    embedding: z.array(z.number()).nullable().optional(),
  })
  .passthrough();

export const sessionEmbedBodySchema = z
  .object({
    sessionId: z.string().optional(),
    tapSessionId: z.string().optional(),
    privateToken: z.string().optional(),
    flowKind: z.string().optional(),
    flowId: z.string().optional(),
    runId: z.string().optional(),
    identity: z.string().optional(),
    source: z.string().optional(),
    linkLabel: z.string().nullable().optional(),
    model: z.unknown().optional(),
    sequence: z.array(z.string()).optional(),
    pow: z.array(z.unknown()).optional(),
    raw: z.unknown().optional(),
  })
  .passthrough();
