import { z } from "zod";

export const createProtocolBodySchema = z
  .object({
    organization_id: z.string().optional(),
    organizationId: z.string().optional(),
    name: z.string().max(200).optional(),
    challenge: z.string().optional(),
    topic: z.string().optional(),
    problem: z.string().optional(),
    durationMinutes: z.number().optional(),
    duration_minutes: z.number().optional(),
    questions: z.unknown().optional(),
    artifacts: z.unknown().optional(),
    files: z.unknown().optional(),
    exactProblemOnCanvas: z.boolean().optional(),
    exact_problem_on_canvas: z.boolean().optional(),
    openingCanvasScene: z.unknown().optional(),
    opening_canvas_scene: z.unknown().optional(),
    generateProblemOnOpen: z.boolean().optional(),
    generate_problem_on_open: z.boolean().optional(),
    catalog_problem_id: z.string().optional(),
    catalogProblemId: z.string().optional(),
    embeddings_problem_id: z.string().optional(),
    embeddingsProblemId: z.string().optional(),
    professor_trace: z.unknown().optional(),
    professorTrace: z.unknown().optional(),
    reference_trace: z.unknown().optional(),
    referenceTrace: z.unknown().optional(),
    raw: z.unknown().optional(),
    answersModelSeed: z.unknown().optional(),
    answers_model_seed: z.unknown().optional(),
    uncertainty_model: z.unknown().optional(),
    commands: z.unknown().optional(),
    sidePanel: z.unknown().optional(),
    side_panel: z.unknown().optional(),
    enforcedChannels: z.unknown().optional(),
    enforced_channels: z.unknown().optional(),
    canvas_capture: z.unknown().optional(),
    protocolSettingId: z.string().nullable().optional(),
    protocol_setting_id: z.string().nullable().optional(),
    requireStudyCode: z.boolean().optional(),
    require_study_code: z.boolean().optional(),
  })
  .passthrough();

export const updateProtocolBodySchema = createProtocolBodySchema;

export const protocolUnsysSeedBodySchema = z
  .object({
    organization_id: z.string().optional(),
    organizationId: z.string().optional(),
    challenge: z.string().optional(),
    topic: z.string().optional(),
    problem: z.string().optional(),
    guidance: z.string().optional(),
    artifacts: z.unknown().optional(),
    files: z.unknown().optional(),
    openingCanvasScene: z.unknown().optional(),
    opening_canvas_scene: z.unknown().optional(),
  })
  .passthrough();

export const protocolFilesBodySchema = z
  .object({
    organization_id: z.string().optional(),
    organizationId: z.string().optional(),
    name: z.string().optional(),
    file_name: z.string().optional(),
    mime_type: z.string().optional(),
    mimeType: z.string().optional(),
    data: z.string().optional(),
    base64: z.string().optional(),
  })
  .passthrough();
