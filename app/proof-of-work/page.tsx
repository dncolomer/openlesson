import type { Metadata } from "next";
import Link from "next/link";
import { MarketingPageShell } from "@/components/marketing/MarketingChrome";
import { MarketingDirectoryHero } from "@/components/marketing/MarketingDirectoryHero";
import { DIGITAL_CANVAS_POW_MODEL_V1 } from "@/lib/pow-models/digital-canvas-v1";
import type { PowActionCategory, PowActionSpec } from "@/lib/pow-models/types";
import {
  EMBED_US_PATH,
  PROOF_OF_WORK_PATH,
  USE_CASES_PATH,
} from "@/lib/marketing/paths";
import { MARKETING_SHELL } from "@/lib/marketing/shell";
import { standardShareSocialMetadata } from "@/lib/og/standard";

const model = DIGITAL_CANVAS_POW_MODEL_V1;

const standardSocial = standardShareSocialMetadata({
  url: `https://uncertain.systems${PROOF_OF_WORK_PATH}`,
});

export const metadata: Metadata = {
  title: `${model.name} (v${model.version})`,
  description:
    "Exactly what the Uncertain Systems digital canvas captures during a verification session, when each event is recorded, and what is never captured.",
  alternates: { canonical: `https://uncertain.systems${PROOF_OF_WORK_PATH}` },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
};

const DIRECTORY_LINKS = [
  {
    href: "#overview",
    index: "01",
    label: "Model overview",
    hint: `Versioned catalog (${model.id}) and future interfaces`,
  },
  {
    href: "#catalog",
    index: "02",
    label: "Captured events",
    hint: `${model.actions.length} typed actions in ${model.id}`,
  },
  {
    href: "#not-captured",
    index: "03",
    label: "Not captured",
    hint: "What is blocked or excluded by design",
  },
] as const;

const CATEGORY_LABELS: Record<PowActionCategory, string> = {
  "canvas-edit": "Canvas edits",
  "clipboard-history": "Clipboard & history",
  "input-cadence": "Input cadence",
  "canvas-viewport": "Viewport navigation",
  attention: "Window & tab focus",
  "canvas-ai": "Canvas commands & prompts",
  speech: "Think-aloud speech",
  idle: "Idle timing",
  session: "Session chat & transcript",
};

const CATEGORY_ORDER: readonly PowActionCategory[] = [
  "canvas-edit",
  "clipboard-history",
  "input-cadence",
  "canvas-viewport",
  "attention",
  "canvas-ai",
  "speech",
  "idle",
  "session",
];

function groupByCategory(actions: readonly PowActionSpec[]) {
  const map = new Map<PowActionCategory, PowActionSpec[]>();
  for (const action of actions) {
    const list = map.get(action.category) ?? [];
    list.push(action);
    map.set(action.category, list);
  }
  return CATEGORY_ORDER.map((category) => ({
    category,
    label: CATEGORY_LABELS[category],
    items: map.get(category) ?? [],
  })).filter((group) => group.items.length > 0);
}

export default function ProofOfWorkPage() {
  const groups = groupByCategory(model.actions);

  return (
    <MarketingPageShell>
      <div data-proof-of-work-page>
        <MarketingDirectoryHero
          data-proof-of-work-hero
          eyebrows={["Proof of work", model.id]}
          title={`${model.name} v${model.version}`}
          directoryEyebrow="On this page"
          directoryTitle="Transparency catalog"
          directoryLead="Generated directly from the live Uncertain Systems codebase so this page matches what the canvas records."
          links={DIRECTORY_LINKS}
          marker="proof-of-work"
        >
          <p>
            Uncertain Systems records how a learner works through a problem on the whiteboard, not
            only their final answer. Every session runs under a named, versioned Proof-of-Work Model
            so learners and institutions can inspect the exact list of events captured.
          </p>
          <p className="text-sm text-[#7e91ac]">
            Active model: <code className="font-mono text-[#eef2f8]">{model.id}</code>. Every stored
            event carries this model version in its metadata.
          </p>
        </MarketingDirectoryHero>

        <section
          id="overview"
          className={`${MARKETING_SHELL} border-t border-[#bad2f5]/14 py-12 sm:py-16`}
        >
          <div className="arch-plate p-6 sm:p-8 lg:p-10">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5eb1ff]">
              01 · Model overview
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-[-0.025em] text-[#eef2f8] sm:text-3xl">
              One versioned contract per learner interface
            </h2>
            <p className="mt-4 max-w-3xl text-[15px] leading-[1.68] text-[#a9b7cc]">
              {model.summary}
            </p>
            <div className="mt-7 grid gap-4 sm:grid-cols-3">
              <div className="border border-[#bad2f5]/14 bg-[#0e192b] p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7e91ac]">
                  Model ID
                </p>
                <p className="mt-1.5 font-mono text-sm font-medium text-[#eef2f8]">{model.id}</p>
                <p className="mt-2 text-xs leading-relaxed text-[#a9b7cc]">
                  Recorded on every stored event across verification links, embeds, and LTI launches.
                </p>
              </div>
              <div className="border border-[#bad2f5]/14 bg-[#0e192b] p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7e91ac]">
                  High-frequency batching
                </p>
                <p className="mt-1.5 font-mono text-sm font-medium text-[#eef2f8]">
                  {model.batching.batchedToolAction} ({model.batching.flushIntervalMs / 1000}s / max{" "}
                  {model.batching.maxEventsPerBatch})
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#a9b7cc]">
                  Batches {model.batching.batchedActions.join(", ")} into compact periodic uploads
                  and flushes when the tab hides or the session ends.
                </p>
              </div>
              <div className="border border-[#bad2f5]/14 bg-[#0e192b] p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7e91ac]">
                  Future interfaces
                </p>
                <p className="mt-1.5 font-mono text-sm font-medium text-[#eef2f8]">
                  Extensible registry
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#a9b7cc]">
                  New interfaces such as code editors, documents, or chat-only sessions can define
                  their own versioned PoW models without changing historical records.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="catalog"
          className={`${MARKETING_SHELL} border-t border-[#bad2f5]/14 py-10 sm:py-14`}
        >
          <div className="mb-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5eb1ff]">
              02 · Captured events ({model.id})
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-[-0.025em] text-[#eef2f8] sm:text-3xl">
              What is captured and when
            </h2>
            <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#a9b7cc]">
              This table is rendered directly from{" "}
              <code className="font-mono text-[#eef2f8]">DIGITAL_CANVAS_POW_MODEL_V1</code>. Every
              entry below reflects the exact event name, trigger, fields, and privacy boundary
              enforced in the canvas interface.
            </p>
          </div>

          <div className="space-y-6">
            {groups.map((group) => (
              <div key={group.category} className="arch-plate overflow-hidden">
                <div className="border-b border-[#bad2f5]/14 bg-[#0e192b] px-5 py-3">
                  <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#eef2f8]">
                    {group.label}
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#bad2f5]/14 bg-[#0b1424] font-mono text-[10px] uppercase tracking-[0.14em] text-[#7e91ac]">
                        <th className="px-5 py-3">Event</th>
                        <th className="px-5 py-3">Trigger</th>
                        <th className="px-5 py-3">Captured fields</th>
                        <th className="px-5 py-3">Delivery &amp; timing</th>
                        <th className="px-5 py-3">Privacy note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#bad2f5]/12">
                      {group.items.map((action) => (
                        <tr key={action.id} className="align-top">
                          <td className="px-5 py-4">
                            <p className="font-medium text-[#eef2f8]">{action.label}</p>
                            <p className="mt-1 font-mono text-xs text-[#7e91ac]">
                              {action.toolName} / {action.toolAction}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-[#a9b7cc]">{action.trigger}</td>
                          <td className="px-5 py-4">
                            <ul className="space-y-1 font-mono text-xs text-[#a9b7cc]">
                              {action.payloadFields.map((field) => (
                                <li key={field.name}>
                                  <span className="font-medium text-[#eef2f8]">{field.name}</span>{" "}
                                  <span className="text-[#7e91ac]">({field.type})</span>
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="px-5 py-4 text-[#a9b7cc]">
                            <span className="inline-block border border-[#5eb1ff]/35 bg-[#5eb1ff]/[0.1] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5eb1ff]">
                              {action.delivery}
                            </span>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#7e91ac]">
                              {action.samplingNote}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-xs leading-relaxed text-[#a9b7cc]">
                            {action.privacyNote}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          id="not-captured"
          className={`${MARKETING_SHELL} border-t border-[#bad2f5]/14 py-10 pb-20 sm:py-14 sm:pb-24`}
        >
          <div className="arch-plate p-6 sm:p-8 lg:p-10">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5eb1ff]">
              03 · Not captured
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-[-0.025em] text-[#eef2f8] sm:text-3xl">
              What is never captured
            </h2>
            <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#a9b7cc]">
              Uncertain Systems avoids invasive surveillance data. The items below are either
              blocked in code or never collected by the canvas interface.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {model.notCaptured.map((item) => (
                <div
                  key={item.label}
                  className="border border-[#bad2f5]/14 bg-[#0e192b] p-5"
                >
                  <h3 className="text-sm font-medium text-[#eef2f8]">{item.label}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#a9b7cc]">{item.detail}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-6 border-t border-[#bad2f5]/14 pt-6 text-sm">
              <Link
                href={USE_CASES_PATH}
                className="font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
              >
                See use cases
              </Link>
              <Link
                href={EMBED_US_PATH}
                className="font-medium text-[#eef2f8] underline decoration-[#bad2f5]/35 underline-offset-4 transition hover:text-[#5eb1ff] hover:decoration-[#5eb1ff]"
              >
                Embed Uncertain Systems
              </Link>
            </div>
          </div>
        </section>
      </div>
    </MarketingPageShell>
  );
}
