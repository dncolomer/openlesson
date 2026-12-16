/**
 * Public marketing copy for the Proof-of-Work Embeddings API (/embeddings).
 * Public-demo level only: no model internals, architecture, training data,
 * features, benchmarks, or customer names.
 */
import {
  EMBEDDINGS_API_PATH,
  HARNESS_PRICING_PATH,
  discoveryMailto,
} from "@/lib/marketing/paths";

export const EMBEDDINGS_API_KEY_MAILTO = discoveryMailto("Proof-of-Work Embeddings API key");
export const LEARNER_SIMULATION_MAILTO = discoveryMailto("Learner Simulation early access");
export const CUSTOM_PROTOCOLS_MAILTO = discoveryMailto("Custom protocols");

export const EMBEDDINGS_PRODUCT_COPY = {
  path: EMBEDDINGS_API_PATH,
  eyebrow: "PROOF-OF-WORK EMBEDDINGS API",
  title: "Embed how someone works, not just what they submit.",
  lead: "Most tools only see a final answer. They miss how a person got there.",
  body: "The Proof-of-Work Embeddings API turns how someone works through a problem, their process trace, into embeddings you can compare across a cohort. Professors use that catalog for three readings: distance to their own uncertainty reference, how the work develops, and how the learner used AI. It sits beside your existing assessment workflow instead of replacing it.",
  primaryCta: "Request an API key",
  primaryHref: EMBEDDINGS_API_KEY_MAILTO,
  secondaryCta: "See pricing",
  secondaryHref: HARNESS_PRICING_PATH,

  whatItDoes: {
    eyebrow: "WHAT IT DOES",
    title: "Compare process traces at cohort scale",
    p1: "When hundreds of people work on the same task, reading every trace by hand is not realistic. Embeddings let your software do the first pass.",
    p2: "Compare traces at cohort scale and surface unusual paths that need a closer look from an instructor or reviewer.",
  },

  useCases: {
    eyebrow: "WHERE IT FITS",
    title: "Standard capture in learning, hiring, and LMS apps",
    items: [
      {
        id: "learning-platforms",
        title: "Learning platforms",
        body: "See where learners get stuck across a course and spot who needs follow-up before an exam.",
      },
      {
        id: "assessment-tools",
        title: "Assessment tools",
        body: "Add process-level signal alongside existing rubrics and review workflows without replacing them.",
      },
      {
        id: "hiring-interviews",
        title: "Hiring and interview tools",
        body: "Compare how candidates work through a take-home or live exercise, not only the final code or write-up.",
      },
      {
        id: "lms-plugins",
        title: "LMS plugins",
        body: "Run Uncertain Systems or your own capture client inside an LMS and send traces to the API for cohort review.",
      },
    ],
  },

  customProtocols: {
    id: "custom-protocols",
    eyebrow: "CUSTOM PROTOCOLS",
    title: "Custom protocols and proof-of-work models",
    body: "Uncertain Systems also designs custom protocols and custom proof-of-work models for very specific use cases. A robotics challenge, or physical training that uses physical sensors, is the kind of setting we mean.",
    cta: "Get in touch",
    ctaHref: CUSTOM_PROTOCOLS_MAILTO,
  },

  integration: {
    eyebrow: "INTEGRATION",
    title: "Send a work trace, get embeddings back",
    body: "Call one HTTPS endpoint with your API key and a structured work trace. Store the returned embedding in your own database and run whatever similarity search or outlier checks fit your stack.",
    requestLabel: "Illustrative request",
    requestSnippet: `POST /v1/embed
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json

{
  "task_id": "problem-14",
  "trace": [
    { "t": 0, "step": "read_prompt" },
    { "t": 42, "step": "draft_approach" },
    { "t": 118, "step": "revise_solution" }
  ]
}`,
    responseLabel: "Illustrative response",
    responseSnippet: `{
  "embedding": [0.018, -0.042, 0.091, "..."]
}`,
    caption: "Illustrative request and response. The exact schema is provided with your API key.",
  },

  privacy: {
    eyebrow: "PRIVACY",
    title: "Hosted API or on-prem deployment",
    body: "Uncertain Systems is open source and runs on your own stack with your own LLM and documents, so learner content stays with you. For embeddings, either use our hosted API, where only the behavioral trace data the model needs is sent and can be sent hashed, or deploy the embeddings model on-prem too, so no data leaves your stack at all.",
  },

  pricing: {
    eyebrow: "PRICING",
    title: "Institution plans and developer pay-as-you-go",
    body: "Uncertain Systems is open source and free to run on your own stack. For institutions, our hosted Proof-of-Work Embeddings API is €0.50–1 per active learner per month on an annual commitment with a usage cap. On-prem deployment of the embeddings model is also available for institutions; talk to us for pricing. For developers, start on the free tier for prototyping, then pay-as-you-go per 1,000 calls with volume discounts; request a key for current rates.",
    pricingCta: "View pricing",
    pricingHref: HARNESS_PRICING_PATH,
    contactCta: "Request an API key",
    contactHref: EMBEDDINGS_API_KEY_MAILTO,
  },

  learnerSimulation: {
    id: "learner-simulation",
    tag: "Early access",
    heading: "Learner Simulation",
    subheading: "Test a problem before a real learner sees it.",
    body: "Design a problem, then see simulated learner data that Uncertain Systems prepares and controls, before it goes in front of a class or a candidate. Simulated sessions sit on your flows. Use them to see where people are likely to stall, how the work develops against recognised taxonomies, how the learner used AI, and how far a path sits from the professor's reference.",
    listTitle: "What the endpoints are for (planned):",
    items: [
      "See simulated learner sessions Uncertain Systems prepared for a flow you designed",
      "See where simulated learners are likely to get stuck or branch off",
      "Read how the work develops against recognised taxonomies before you use the problem",
      "Compare real sessions with distance to the professor's reference",
      "Prototype assessments without any real student data",
    ],
    cta: "We're opening this as an API. Request early access.",
    ctaHref: LEARNER_SIMULATION_MAILTO,
  },
} as const;
