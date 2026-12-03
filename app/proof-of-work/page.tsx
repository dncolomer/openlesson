import type { Metadata } from "next";
import Link from "next/link";
import { MarketingPageShell, SectionHeading } from "@/components/marketing/MarketingChrome";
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
            Uncertain Systems records how a learner works through a problem on the
            whiteboard, not only their final answer. Every session runs under a
            named, versioned Proof-of-Work Model so learners and institutions can
            inspect the exact list of events captured.
          </p>
          <p className="text-sm text-[#787166]">
            Active model: <code className="font-mono-editorial text-[#181715]">{model.id}</code>.
            Every stored event carries this model version in its metadata.
          </p>
        </MarketingDirectoryHero>

        <section
          id="overview"
          className="border-t border-[#181715]/10 bg-[#FAF8F4] py-16 sm:py-24"
        >
          <div className={MARKETING_SHELL}>
            <SectionHeading
              eyebrow="01 · Model overview"
              title="One versioned contract per learner interface"
            />
            <p className="mt-5 max-w-3xl text-[16px] leading-[1.7] text-[#4A4640]">
              {model.summary}
            </p>
            <div className="mt-10 grid gap-10 border-t border-[#181715]/12 pt-10 sm:grid-cols-3">
              <div>
                <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#8C4F32]">
                  Model ID
                </p>
                <p className="font-mono-editorial mt-2 text-sm text-[#181715]">{model.id}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4A4640]">
                  Recorded on every stored event across verification links,
                  embeds, and LTI launches.
                </p>
              </div>
              <div>
                <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#8C4F32]">
                  High-frequency batching
                </p>
                <p className="font-mono-editorial mt-2 text-sm text-[#181715]">
                  {model.batching.batchedToolAction} ({model.batching.flushIntervalMs / 1000}s / max{" "}
                  {model.batching.maxEventsPerBatch})
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4A4640]">
                  Batches {model.batching.batchedActions.join(", ")} into compact
                  periodic uploads and flushes when the tab hides or the session
                  ends.
                </p>
              </div>
              <div>
                <p className="font-mono-editorial text-[10px] uppercase tracking-[0.2em] text-[#8C4F32]">
                  Future interfaces
                </p>
                <p className="font-mono-editorial mt-2 text-sm text-[#181715]">
                  Extensible registry
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4A4640]">
                  New interfaces such as code editors, documents, or chat-only
                  sessions can define their own versioned PoW models without
                  changing historical records.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="catalog" className={`${MARKETING_SHELL} py-16 sm:py-24`}>
          <SectionHeading
            eyebrow={`02 · Captured events (${model.id})`}
            title="What is captured and when"
          />
          <p className="mt-4 max-w-3xl text-[15px] leading-[1.7] text-[#4A4640]">
            This table is rendered directly from{" "}
            <code className="font-mono-editorial text-[#181715]">DIGITAL_CANVAS_POW_MODEL_V1</code>.
            Every entry below reflects the exact event name, trigger, fields,
            and privacy boundary enforced in the canvas interface.
          </p>

          <div className="mt-12 space-y-14">
            {groups.map((group) => (
              <div key={group.category}>
                <h3 className="font-mono-editorial border-b border-[#181715]/20 pb-3 text-xs uppercase tracking-[0.22em] text-[#8C4F32]">
                  {group.label}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="font-mono-editorial border-b border-[#181715]/12 text-[10px] uppercase tracking-[0.16em] text-[#787166]">
                        <th className="py-3 pr-5">Event</th>
                        <th className="px-4 py-3">Trigger</th>
                        <th className="px-4 py-3">Captured fields</th>
                        <th className="px-4 py-3">Delivery &amp; timing</th>
                        <th className="py-3 pl-4">Privacy note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#181715]/10">
                      {group.items.map((action) => (
                        <tr key={action.id} className="align-top">
                          <td className="py-4 pr-5">
                            <p className="font-medium text-[#181715]">{action.label}</p>
                            <p className="font-mono-editorial mt-1 text-xs text-[#787166]">
                              {action.toolName} / {action.toolAction}
                            </p>
                          </td>
                          <td className="px-4 py-4 text-[#4A4640]">{action.trigger}</td>
                          <td className="px-4 py-4">
                            <ul className="font-mono-editorial space-y-1 text-xs text-[#4A4640]">
                              {action.payloadFields.map((field) => (
                                <li key={field.name}>
                                  <span className="text-[#181715]">{field.name}</span>{" "}
                                  <span className="text-[#787166]">({field.type})</span>
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="px-4 py-4 text-[#4A4640]">
                            <span className="font-mono-editorial inline-block border border-[#181715]/15 bg-[#EFEAE0] px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-[#181715]">
                              {action.delivery}
                            </span>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#787166]">
                              {action.samplingNote}
                            </p>
                          </td>
                          <td className="py-4 pl-4 text-xs leading-relaxed text-[#4A4640]">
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
          className="border-t border-[#181715]/10 bg-[#EFEAE0]/55 py-16 sm:py-24"
        >
          <div className={MARKETING_SHELL}>
            <SectionHeading eyebrow="03 · Not captured" title="What is never captured" />
            <p className="mt-4 max-w-3xl text-[15px] leading-[1.7] text-[#4A4640]">
              Uncertain Systems avoids invasive surveillance data. The items
              below are either blocked in code or never collected by the canvas
              interface.
            </p>
            <div className="mt-10 grid gap-8 border-t border-[#181715]/12 pt-10 md:grid-cols-2">
              {model.notCaptured.map((item) => (
                <div key={item.label} className="border-b border-[#181715]/10 pb-6">
                  <h3 className="font-display text-xl font-normal text-[#181715]">{item.label}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A4640]">{item.detail}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap gap-6 text-sm">
              <Link
                href={USE_CASES_PATH}
                className="font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 hover:text-[#8C4F32]"
              >
                See use cases
              </Link>
              <Link
                href={EMBED_US_PATH}
                className="font-medium text-[#181715] underline decoration-[#8C4F32]/50 underline-offset-4 hover:text-[#8C4F32]"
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
