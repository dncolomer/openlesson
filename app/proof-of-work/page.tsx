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
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-300">
            Uncertain Systems records how a learner works through a problem on the
            whiteboard, not only their final answer. Every session runs under a
            named, versioned Proof-of-Work Model so learners and institutions can
            inspect the exact list of events captured.
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400">
            Active model: <code className="text-zinc-200">{model.id}</code>.
            Every stored event carries this model version in its metadata.
          </p>
        </MarketingDirectoryHero>

        <section
          id="overview"
          className={`${MARKETING_SHELL} py-12 sm:py-16`}
        >
          <div className="console-copy border border-zinc-800/90 bg-zinc-950/60 p-6 sm:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-400">
              01 · Model overview
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-white">
              One versioned contract per learner interface
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-300">
              {model.summary}
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="border border-zinc-800/80 bg-black/50 p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-400">
                  Model ID
                </p>
                <p className="mt-1 font-mono text-sm text-white">{model.id}</p>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Recorded on every stored event across public links, private
                  links, embeds, and LTI launches.
                </p>
              </div>
              <div className="border border-zinc-800/80 bg-black/50 p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-400">
                  High-frequency batching
                </p>
                <p className="mt-1 font-mono text-sm text-white">
                  {model.batching.batchedToolAction} ({model.batching.flushIntervalMs / 1000}s / max{" "}
                  {model.batching.maxEventsPerBatch})
                </p>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Batches {model.batching.batchedActions.join(", ")} into compact
                  periodic uploads and flushes when the tab hides or the session
                  ends.
                </p>
              </div>
              <div className="border border-zinc-800/80 bg-black/50 p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-400">
                  Future interfaces
                </p>
                <p className="mt-1 font-mono text-sm text-white">
                  Extensible registry
                </p>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  New interfaces such as code editors, documents, or chat-only
                  sessions can define their own versioned PoW models without
                  changing historical records.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="catalog"
          className={`${MARKETING_SHELL} py-8 sm:py-12`}
        >
          <div className="mb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-400">
              02 · Captured events ({model.id})
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-white">
              What is captured and when
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-400">
              This table is rendered directly from{" "}
              <code className="text-zinc-300">DIGITAL_CANVAS_POW_MODEL_V1</code>.
              Every entry below reflects the exact event name, trigger, fields,
              and privacy boundary enforced in the canvas interface.
            </p>
          </div>

          <div className="space-y-8">
            {groups.map((group) => (
              <div
                key={group.category}
                className="console-copy border border-zinc-800/90 bg-zinc-950/60"
              >
                <div className="border-b border-zinc-800/90 px-5 py-3.5">
                  <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-200">
                    {group.label}
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800/80 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                        <th className="px-5 py-3">Event</th>
                        <th className="px-5 py-3">Trigger</th>
                        <th className="px-5 py-3">Captured fields</th>
                        <th className="px-5 py-3">Delivery &amp; timing</th>
                        <th className="px-5 py-3">Privacy note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {group.items.map((action) => (
                        <tr key={action.id} className="align-top">
                          <td className="px-5 py-4">
                            <p className="font-medium text-white">{action.label}</p>
                            <p className="mt-1 font-mono text-xs text-zinc-400">
                              {action.toolName} / {action.toolAction}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-zinc-300">{action.trigger}</td>
                          <td className="px-5 py-4">
                            <ul className="space-y-1 font-mono text-xs text-zinc-300">
                              {action.payloadFields.map((field) => (
                                <li key={field.name}>
                                  <span className="text-zinc-100">{field.name}</span>{" "}
                                  <span className="text-zinc-500">({field.type})</span>
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="px-5 py-4 text-zinc-300">
                            <span className="inline-block border border-zinc-700 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-200">
                              {action.delivery}
                            </span>
                            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                              {action.samplingNote}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-xs leading-relaxed text-zinc-300">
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
          className={`${MARKETING_SHELL} py-8 pb-20 sm:py-12 sm:pb-24`}
        >
          <div className="console-copy border border-zinc-800/90 bg-zinc-950/60 p-6 sm:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-400">
              03 · Not captured
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-white">
              What is never captured
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-400">
              Uncertain Systems avoids invasive surveillance data. The items
              below are either blocked in code or never collected by the canvas
              interface.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {model.notCaptured.map((item) => (
                <div
                  key={item.label}
                  className="border border-zinc-800/80 bg-black/50 p-4"
                >
                  <h3 className="text-sm font-medium text-white">{item.label}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-4 border-t border-zinc-800/80 pt-6 text-sm">
              <Link
                href={USE_CASES_PATH}
                className="text-zinc-300 underline underline-offset-4 hover:text-white"
              >
                See use cases
              </Link>
              <Link
                href={EMBED_US_PATH}
                className="text-zinc-300 underline underline-offset-4 hover:text-white"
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
