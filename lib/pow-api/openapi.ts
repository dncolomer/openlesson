import { AGENT_TOOL_SURFACE } from "@/lib/pow-api/agent-tool-surface";
import { MCP_EVIDENCE_TOOLS } from "@/lib/pow-api/mcp-tools/evidence-tools";
import { MCP_OAUTH_SCOPES } from "@/lib/pow-api/mcp-oauth/config";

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
  const mcpByName = new Map(MCP_EVIDENCE_TOOLS.map((t) => [t.name, t]));
  const paths: Record<string, Record<string, OpenApiOperation>> = {};

  for (const entry of AGENT_TOOL_SURFACE) {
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
      security: [{ bearerAuth: [entry.scope] }, { oauth2: [entry.scope] }],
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

  return {
    openapi: "3.1.0",
    info: {
      title: "Uncertain Systems Verification API (v3)",
      version: "3.0.0",
      description:
        "Canonical REST API for Embeddable Knowledge Verification Protocols and Knowledge Regions (full parity with POST /api/mcp).",
    },
    servers: [{ url: base }],
    paths,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          description: "API key (`sk_...`) or MCP OAuth access token (`oat_...`).",
        },
        oauth2: {
          type: "oauth2",
          flows: {
            authorizationCode: {
              authorizationUrl: `${base}/api/oauth/authorize`,
              tokenUrl: `${base}/api/oauth/token`,
              scopes: Object.fromEntries(
                MCP_OAUTH_SCOPES.map((s) => [s, `Scope ${s}`]),
              ),
            },
          },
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
