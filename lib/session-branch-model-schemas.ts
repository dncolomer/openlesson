import type { JsonSchema } from "@/lib/xai-client";

const NODE_PROPERTIES = {
  title: { type: "string" },
  question: { type: "string" },
  territory: { type: "string" },
  observation: { type: "string" },
  edgePrice: { type: "number" },
} as const;

const NODE_REQUIRED = ["title", "question", "territory", "observation", "edgePrice"] as const;

const ROOT_PROPERTIES = {
  premise: { type: "string" },
  question: { type: "string" },
  territory: { type: "string" },
  observation: { type: "string" },
} as const;

function objectSchema(
  name: string,
  required: string[],
  properties: Record<string, unknown>,
): JsonSchema {
  return {
    name,
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      required,
      properties,
    },
  };
}

function nodeItemSchema(extra: Record<string, unknown> = {}, extraRequired: string[] = []) {
  return {
    type: "object",
    additionalProperties: false,
    required: [...extraRequired, ...NODE_REQUIRED],
    properties: { ...extra, ...NODE_PROPERTIES },
  };
}

export function regionSchema(): JsonSchema {
  return objectSchema("session_branch_regions", ["premise", "question", "territory", "observation", "regions"], {
    ...ROOT_PROPERTIES,
    regions: { type: "array", items: nodeItemSchema() },
  });
}

export function avenueSchema(): JsonSchema {
  return objectSchema("session_branch_avenues", ["avenues"], {
    avenues: {
      type: "array",
      items: nodeItemSchema({ region: { type: "number" } }, ["region"]),
    },
  });
}

export function singleRegionSchema(): JsonSchema {
  return objectSchema("session_branch_region", ["region"], {
    region: nodeItemSchema(),
  });
}

export function inquirySchema(): JsonSchema {
  return objectSchema("session_branch_inquiries", ["inquiries"], {
    inquiries: {
      type: "array",
      items: nodeItemSchema(
        { region: { type: "number" }, avenue: { type: "number" } },
        ["region", "avenue"],
      ),
    },
  });
}

export function childrenSchema(): JsonSchema {
  return objectSchema("session_branch_children", ["children"], {
    children: { type: "array", items: nodeItemSchema() },
  });
}
