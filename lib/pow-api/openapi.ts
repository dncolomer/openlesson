import {
  AGENT_COMPAT_REST_SURFACE,
  AGENT_TOOL_SURFACE,
} from "@/lib/pow-api/agent-tool-surface";
import {
  MCP_COMPAT_EVIDENCE_TOOLS,
  MCP_EVIDENCE_TOOLS,
} from "@/lib/pow-api/mcp-tools/evidence-tools";

type OpenApiOperation = {
  operationId: string;
  summary: string;
  tags: string[];
  security: Array<Record<string, string[]>>;
  parameters?: Array<Record<string, unknown>>;
  requestBody?: Record<string, unknown>;
  responses: Record<string, unknown>;
};

export function buildV3OpenApiSpec(origin = "https://uncertain.systems") {
  const base = origin.replace(/\/+$/, "");
  const mcpByName = new Map(
    [...MCP_EVIDENCE_TOOLS, ...MCP_COMPAT_EVIDENCE_TOOLS].map((t) => [t.name, t]),
  );
  const paths: Record<string, Record<string, OpenApiOperation>> = {};

  const surface = [...AGENT_TOOL_SURFACE, ...AGENT_COMPAT_REST_SURFACE];
  for (const entry of surface) {
    const restPath = entry.rest.path;
    const method = entry.rest.method.toLowerCase();
    const mcp = mcpByName.get(entry.name);
    const inputSchema = (mcp?.inputSchema ?? { type: "object", properties: {} }) as {
      type?: string;
      properties?: Record<string, Record<string, unknown>>;
      required?: string[];
    };

    const pathParams: Array<Record<string, unknown>> = [];
    for (const m of restPath.matchAll(/\{([a-zA-Z0-9_]+)\}/g)) {
      const paramName = m[1]!;
      const prop = inputSchema.properties?.[paramName];
      pathParams.push({
        name: paramName,
        in: "path",
        required: true,
        description: typeof prop?.description === "string" ? prop.description : undefined,
        schema: { type: "string" },
      });
    }

    const queryParams: Array<Record<string, unknown>> = [];
    const bodyProps: Record<string, Record<string, unknown>> = {};
    const bodyRequired: string[] = [];
    const pathParamNames = new Set(pathParams.map((p) => String(p.name)));
    const reqSet = new Set(inputSchema.required ?? []);

    for (const [k, prop] of Object.entries(inputSchema.properties ?? {})) {
      if (pathParamNames.has(k)) continue;
      if (method === "get" || method === "delete") {
        queryParams.push({
          name: k,
          in: "query",
          required: reqSet.has(k),
          description: typeof prop?.description === "string" ? prop.description : undefined,
          schema: { type: typeof prop?.type === "string" ? prop.type : "string" },
        });
      } else {
        bodyProps[k] = prop;
        if (reqSet.has(k)) bodyRequired.push(k);
      }
    }

    const op: OpenApiOperation = {
      operationId: entry.name,
      summary: entry.summary,
      tags: [entry.family === "protocol" ? "Protocols" : "Knowledge Regions"],
      security: [{ bearerAuth: [entry.scope] }],
      ...((pathParams.length || queryParams.length)
        ? { parameters: [...pathParams, ...queryParams] }
        : {}),
      ...(Object.keys(bodyProps).length > 0
        ? {
            requestBody: {
              required: true,
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: bodyProps,
                    ...(bodyRequired.length ? { required: bodyRequired } : {}),
                  },
                },
              },
            },
          }
        : {}),
      responses: {
        "200": { description: "Success" },
        "400": { $ref: "#/components/responses/ErrorResponse" },
        "401": { $ref: "#/components/responses/ErrorResponse" },
        "403": { $ref: "#/components/responses/ErrorResponse" },
        "404": { $ref: "#/components/responses/ErrorResponse" },
      },
    };

    if (!paths[restPath]) paths[restPath] = {};
    paths[restPath][method] = op;
  }

  paths["/api/v3/commands/invoke"] = {
    post: {
      operationId: "invoke_command",
      summary: "Run an extended command from the hosted canvas. Uses the run secret, not an API key.",
      tags: ["Canvas"],
      security: [],
      responses: {
        "200": { description: "Command result" },
        "400": { $ref: "#/components/responses/ErrorResponse" },
      },
    },
  };
  const assetPath = "/api/v3/protocol-settings/{id}/assets";
  paths[assetPath] = {
    ...(paths[assetPath] || {}),
    delete: {
      operationId: "delete_protocol_setting_asset",
      summary: "Remove a still uploaded for a protocol setting.",
      tags: ["Protocols"],
      security: [{ bearerAuth: ["org:write"] }],
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } },
      ],
      responses: {
        "200": { description: "Asset removed" },
        "400": { $ref: "#/components/responses/ErrorResponse" },
        "401": { $ref: "#/components/responses/ErrorResponse" },
        "404": { $ref: "#/components/responses/ErrorResponse" },
      },
    },
  };
  for (const [route, methods] of Object.entries(paths)) {
    if (!route.startsWith("/api/v3/protocols")) continue;
    const alias = route
      .replace("/api/v3/protocols", "/api/v3/activities")
      .replaceAll("{protocolId}", "{activityId}");
    paths[alias] = {};
    for (const [method, op] of Object.entries(methods)) {
      paths[alias][method] = {
        ...op,
        operationId: `${op.operationId}_as_activity`,
        summary: `${op.summary} Alias of ${method.toUpperCase()} ${route}.`,
      };
    }
  }
  const missing: OpenApiOperation = {
    operationId: "unknown_v3_route",
    summary: "Unknown /api/v3 path. Returns the JSON error envelope.",
    tags: ["Meta"],
    security: [],
    responses: { "404": { $ref: "#/components/responses/ErrorResponse" } },
  };
  paths["/api/v3/{slug}"] = {
    get: { ...missing, operationId: "unknown_v3_get" },
    post: { ...missing, operationId: "unknown_v3_post" },
    patch: { ...missing, operationId: "unknown_v3_patch" },
    put: { ...missing, operationId: "unknown_v3_put" },
    delete: { ...missing, operationId: "unknown_v3_delete" },
  };
  paths["/api/v3/openapi.json"] = {
    get: {
      operationId: "get_openapi",
      summary: "This OpenAPI document.",
      tags: ["Meta"],
      security: [],
      responses: { "200": { description: "OpenAPI 3.1" } },
    },
  };

  return {
    openapi: "3.1.0",
    info: {
      title: "Uncertain Systems Verification API (v3)",
      version: "3.0.0",
      description:
        "Uncertain Systems public agent API. Professor journey: catalog pick or create, optional professor canvas trace, prepare-problem, view-only uncertainty tree, class-level readings (Reference Proximity, Mental Model Maturity, AI use, Skills Model). Engine: v3 proof-of-work embeddings. MCP at POST /api/mcp matches the journey tools.",
    },
    servers: [{ url: base }],
    paths,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          description: "Organization API key (`sk_...`).",
        },
      },
      responses: {
        ErrorResponse: {
          description: "Standardized API error envelope",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  error: {
                    type: "object",
                    properties: {
                      code: { type: "string" },
                      message: { type: "string" },
                    },
                    required: ["code", "message"],
                  },
                },
                required: ["error"],
              },
            },
          },
        },
      },
    },
  };
}
