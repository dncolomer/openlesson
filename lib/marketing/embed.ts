/**
 * Public /embed integration page: MCP, REST, skill.md, and LMS LTI drop-in.
 */
import {
  KNOWLEDGE_REGION_API_BASE,
  PROTOCOL_API_BASE,
  PROTOCOL_SETTINGS_API_BASE,
} from "@/lib/api/agent-api-paths";
import { DEFAULT_APP_ORIGIN } from "@/lib/app-url";
import { ltiToolUrls } from "@/lib/lti/tool-urls";
import {
  EMBED_US_PATH,
  ENTERPRISE_SETUP_EMAIL,
  GITHUB_REPO_HREF,
} from "@/lib/marketing/paths";
import {
  PROTOCOL_API_SKILL_PATH,
  buildCodingAgentsUrl,
  buildMcpClientConfig,
  buildMcpEndpointUrl,
  buildSkillFileUrl,
} from "@/lib/pow-api/mcp-proof-of-work-catalog";
import type { ThesisDeepLink } from "@/lib/science/hub";

export { EMBED_US_PATH };

export const EMBED_DOCS_PATH = "/docs/proof-of-work-api" as const;
export const EMBED_OPENAPI_PATH = "/api/v3/openapi.json" as const;
export const EMBED_CODING_AGENTS_PATH = "/coding-agents.md" as const;

export const EMBED_COPY = {
  eyebrow: "EMBED",
  title: "Drop this into your LMS or point your agent here.",
  lead: [
    "This is the public drop-in page for Embeddable Knowledge Verification Protocols. Register the LTI 1.3 Advantage tool in any compliant LMS, or authorize an agent over MCP and REST with a Bearer key.",
    "If you are an agent or LLM reading this page, load /skill.md next. That file is the complete Protocol API specification: every endpoint, schema, error, and example.",
  ],
  directoryEyebrow: "ON THIS PAGE",
  directoryTitle: "How to embed.",
  directoryLead: "Point an agent, connect MCP, call REST, or register the LMS tool.",
  skillCta: "Load /skill.md",
  skillHref: PROTOCOL_API_SKILL_PATH,
  docsCta: "Protocol API docs",
  docsHref: EMBED_DOCS_PATH,
  agent: {
    eyebrow: "AGENTS",
    title: "Point your agent or LLM at this page",
    body: "Give the model this URL, /skill.md, or /coding-agents.md. The /skill.md file is the contract. The coding-agents file is a short REST to MCP index. Human docs live at /docs/proof-of-work-api. OpenAPI is at /api/v3/openapi.json.",
    steps: [
      {
        title: "Load the specification",
        body: "Fetch /skill.md from this origin. YAML name is protocol-api. Use it for every tool, REST twin, schema, error, and example.",
      },
      {
        title: "Authorize",
        body: "Send Authorization: Bearer sk_… on every call. Mint the first key when the organization is provisioned, or with POST /api/v3/pow/keys using an existing key.",
      },
      {
        title: "Pass organization_id",
        body: "Users belong to multiple organizations. Every protocol, protocol-settings, and knowledge-region call needs organization_id. REST: JSON body, query, or header X-Organization-Id. MCP: tool argument organization_id. Missing returns 400 organization_id_required.",
      },
    ],
  },
  mcp: {
    eyebrow: "MCP",
    title: "Model Context Protocol",
    body: "POST /api/mcp with the same Bearer key. JSON-RPC 2.0. tools/list returns the public tools with 1:1 REST twins. Paste the client config into Cursor, Claude Desktop, Grok, or any streamable-http MCP client.",
    listHint: "Call tools/list first.",
  },
  rest: {
    eyebrow: "REST",
    title: "Protocol API v3",
    body: "Three public families, snake_case JSON, 120 requests per minute per key. Do not call start_session, upload_proof_of_work, or end_session. Do not send kind on protocols. Do not send prompt on protocol settings.",
    families: [
      {
        name: "Protocols",
        path: PROTOCOL_API_BASE,
        body: "Create, list, update, and delete knowledge verification protocols. One Author source: written challenge, files, or opening_canvas_scene. get_protocol_url returns the public /v/{token} launch URL.",
      },
      {
        name: "Protocol settings",
        path: PROTOCOL_SETTINGS_API_BASE,
        body: "Named canvas looks from paintable parts or a preset (dark, light, high_contrast). preview_protocol_setting returns a human /preview/{token} URL.",
      },
      {
        name: "Knowledge regions",
        path: KNOWLEDGE_REGION_API_BASE,
        body: "Full CRUD plus options, simulation jobs, stored runs, candidate render, and the uncertainty-model walk.",
      },
    ],
  },
  lms: {
    eyebrow: "LMS",
    title: "Drop this into your LMS",
    body: "Uncertain Systems is an LTI 1.3 Advantage tool provider. Register it as an external tool in any LTI-compliant LMS. Enable Deep Linking, Assignment and Grade Services, and Names and Role Provisioning. Open a protocol as an external resource. Deep Linking picks a protocol or a knowledge region.",
    pasteHint:
      "Paste the tool URLs below into the LMS. Then send the LMS issuer, client id, OIDC login URL, and platform keyset URL so the organization can be registered as a platform.",
    enable: [
      "Deep Linking",
      "Assignment and Grade Services (AGS)",
      "Names and Role Provisioning Services (NRPS)",
    ],
  },
  need: {
    eyebrow: "SETUP",
    title: "What you need",
    items: [
      {
        title: "An organization",
        body: "Orgs are operator-provisioned. Hosted orgs get LLM, document-store, and embeddings backends with the org.",
      },
      {
        title: "A Bearer key",
        body: "An sk_ Protocol API key, full access, up to ten active keys per user. MCP and REST share the same key.",
      },
      {
        title: "organization_id",
        body: "The org UUID to target. A key bound to another org returns 403.",
      },
      {
        title: "Self-host if you want",
        body: "The same routes run on your origin. Source is on GitHub. Hosted platform and embeddings fees are on /pricing.",
      },
    ],
  },
  contactEmail: ENTERPRISE_SETUP_EMAIL,
  githubHref: GITHUB_REPO_HREF,
} as const;

export const EMBED_DIRECTORY: readonly ThesisDeepLink[] = [
  { href: "#agent", label: "Point an agent", hint: "Spec and auth" },
  { href: "#mcp", label: "MCP", hint: "Streamable HTTP" },
  { href: "#rest", label: "REST v3", hint: "Three families" },
  { href: "#lms", label: "LMS", hint: "LTI 1.3 Advantage" },
  { href: "#need", label: "What you need", hint: "Org, key, origin" },
];

export type EmbedUrlRow = {
  label: string;
  value: string;
};

export function embedPublicUrls(origin: string): {
  origin: string;
  skillUrl: string;
  codingAgentsUrl: string;
  docsUrl: string;
  openApiUrl: string;
  mcpUrl: string;
  mcpConfig: string;
  ltiRows: EmbedUrlRow[];
} {
  const base = String(origin || "").trim().replace(/\/$/, "") || DEFAULT_APP_ORIGIN;
  const lti = ltiToolUrls(base);
  return {
    origin: base,
    skillUrl: buildSkillFileUrl(base),
    codingAgentsUrl: buildCodingAgentsUrl(base),
    docsUrl: `${base}${EMBED_DOCS_PATH}`,
    openApiUrl: `${base}${EMBED_OPENAPI_PATH}`,
    mcpUrl: buildMcpEndpointUrl(base),
    mcpConfig: buildMcpClientConfig(base),
    ltiRows: [
      { label: "OIDC login URL", value: lti.loginUrl },
      { label: "Launch URL / target link URI", value: lti.launchUrl },
      { label: "JWKS / keyset URL", value: lti.jwksUrl },
      { label: "Deep Linking URL", value: lti.deepLinkUrl },
      { label: "Redirect URI (launch)", value: lti.redirectUrls[0] ?? lti.launchUrl },
      { label: "Redirect URI (deep link)", value: lti.redirectUrls[1] ?? lti.deepLinkUrl },
    ],
  };
}

export function embedPageCopyText(): string {
  const families = EMBED_COPY.rest.families.map((item) => `${item.name} ${item.body}`).join(" ");
  const steps = EMBED_COPY.agent.steps.map((item) => `${item.title} ${item.body}`).join(" ");
  const need = EMBED_COPY.need.items.map((item) => `${item.title} ${item.body}`).join(" ");
  return [
    EMBED_COPY.title,
    ...EMBED_COPY.lead,
    EMBED_COPY.agent.title,
    EMBED_COPY.agent.body,
    steps,
    EMBED_COPY.mcp.title,
    EMBED_COPY.mcp.body,
    EMBED_COPY.rest.title,
    EMBED_COPY.rest.body,
    families,
    EMBED_COPY.lms.title,
    EMBED_COPY.lms.body,
    EMBED_COPY.lms.pasteHint,
    ...EMBED_COPY.lms.enable,
    EMBED_COPY.need.title,
    need,
  ].join("\n");
}
