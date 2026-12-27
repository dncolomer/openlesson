import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FamilyTypeTrack, SkillsModelUnlock } from "@/components/readings/readings-charts";
import { PersonRunsView } from "@/components/readings/person-runs-view";
import { presentHostedResultsDemoGroup, presentHostedResultsDemoPerson } from "@/lib/demo/hosted-results-demo";
import { requestV4SkillsModel } from "@/lib/flowcfg-embeddings-api";
import { resolveSkillsModel } from "@/lib/readings/skills-model";
import {
  presentPersonReadings,
  presentThreeReadingsFromLti,
  visibleAiUseFamilies,
} from "@/lib/readings/three-readings";
import {
  parseMentalModelMaturity,
  parseSkillsInput,
  parseV4AiUse,
  referenceProximityFromStored,
  skillsModelUnlockCopy,
  unavailableSkillsModel,
} from "@/lib/readings/v4-axes";
import { sampleLtiActivityResults } from "@/lib/lti/activity-results-fixture";

describe("v4 host parsers", () => {
  it("uses value_band and never band when they disagree", () => {
    const parsed = parseMentalModelMaturity({
      mental_model_maturity: {
        value: 0.62,
        band: "partial",
        value_band: "connected",
        confidence: 0.7,
        inconclusive: false,
      },
    });
    expect(parsed?.value).toBe(0.62);
    expect(parsed?.value_band).toBe("connected");
    expect(parsed?.definition).toBe("Linked across steps");
  });

  it("computes pre-v4 maturity from solo probabilities", () => {
    const parsed = parseMentalModelMaturity({
      taxonomies: [
        {
          id: "solo",
          types: [
            { id: "prestructural", score: 0.05, confidence: 0.05, uncertain: true },
            { id: "unistructural", score: 0.1, confidence: 0.1, uncertain: true },
            { id: "multistructural", score: 0.15, confidence: 0.15, uncertain: true },
            { id: "relational", score: 0.6, confidence: 0.6, uncertain: false },
            { id: "extended_abstract", score: 0.1, confidence: 0.1, uncertain: true },
          ],
        },
      ],
    });
    expect(parsed?.value).toBeCloseTo(0.65);
    expect(parsed?.value_band).toBe("connected");
  });

  it("parses v4 ai_use axes and skills_input", () => {
    const host = {
      ai_use: {
        content: {
          label: "none",
          raw_label: "none",
          confidence: 0.82,
          inconclusive: false,
          probabilities: { none: 0.82, recall: 0.1, operate: 0.05, outsource: 0.03 },
        },
        agency: {
          label: "inconclusive",
          raw_label: "mid",
          confidence: 0.4,
          inconclusive: true,
          probabilities: { none: 0.3, pre: 0.2, mid: 0.4, post: 0.1 },
        },
        critique: {
          label: "inconclusive",
          raw_label: "skim",
          confidence: 0.35,
          inconclusive: true,
          probabilities: { none: 0.2, skim: 0.35, verify: 0.3, reconstruct: 0.15 },
        },
      },
      skills_input: {
        solo: [0, 0, 0.3, 0.7, 0],
        bloom: [0, 0, 0, 0.4, 0.6, 0],
        dok: [0, 0, 1, 0],
        dreyfus: [0, 0, 1, 0, 0],
      },
    };
    const ai = parseV4AiUse(host);
    expect(ai.map((row) => row.id)).toEqual(["content", "agency", "critique"]);
    expect(parseSkillsInput(host)?.solo).toEqual([0, 0, 0.3, 0.7, 0]);
    expect(parseSkillsInput(host)?.bloom).toHaveLength(6);
    expect(parseSkillsInput(host)?.dok).toHaveLength(4);
    expect(parseSkillsInput(host)?.dreyfus).toHaveLength(5);
  });

  it("converts legacy taxonomy maps into canonical skills_input arrays", () => {
    const parsed = parseSkillsInput({
      skills_input: {
        solo: { relational: 0.7, multistructural: 0.3 },
        bloom: { evaluate: 0.6, analyse: 0.4 },
        dok: { strategic_thinking: 1 },
        dreyfus: { competent: 1 },
      },
    });
    expect(parsed?.solo).toEqual([0, 0, 0.3, 0.7, 0]);
    expect(parsed?.bloom).toEqual([0, 0, 0, 0.4, 0.6, 0]);
    expect(parsed?.dok).toEqual([0, 0, 1, 0]);
    expect(parsed?.dreyfus).toEqual([0, 0, 1, 0, 0]);
    const fromTaxonomies = parseSkillsInput({
      taxonomies: [
        { id: "solo", types: [{ id: "relational", score: 1, confidence: 1, uncertain: false }] },
        { id: "bloom", types: [{ id: "evaluate", score: 1, confidence: 1, uncertain: false }] },
        { id: "dok", types: [{ id: "strategic_thinking", score: 1, confidence: 1, uncertain: false }] },
        { id: "dreyfus", types: [{ id: "competent", score: 1, confidence: 1, uncertain: false }] },
      ],
    });
    expect(fromTaxonomies?.solo).toEqual([0, 0, 0, 1, 0]);
  });

  it("reads cosine proximity from stored distance without vector math", () => {
    const proximity = referenceProximityFromStored({
      distanceResult: {
        problem_id: "p",
        model: "flowcfg-v3-skill-d96",
        model_version: "4.0.0",
        distances: [
          {
            reference_id: "r",
            reference_source: "professor",
            distance: 0.25,
            cosine_similarity: null,
            l2_distance: null,
          },
        ],
        average: { distance: 0.25, cosine_similarity: null, l2_distance: null },
        uncertainty_tree: null,
      },
    });
    expect(proximity.cosine_similarity).toBeCloseTo(0.75);
  });
});

describe("v4 product behaviour", () => {
  it("hides agency and critique when content is none", () => {
    const person = presentPersonReadings({
      id: "s1",
      displayName: "Learner",
      aiUseTaxonomies: [
        { id: "content", types: [{ id: "none", score: 0.9, confidence: 0.85, uncertain: false }] },
        { id: "agency", types: [{ id: "mid", score: 0.4, confidence: 0.3, uncertain: true }] },
        { id: "critique", types: [{ id: "skim", score: 0.4, confidence: 0.3, uncertain: true }] },
      ],
    });
    expect(visibleAiUseFamilies(person.aiUse).map((row) => row.id)).toEqual(["content"]);
  });

  it("returns insufficient Skills Model below 3 sessions and ready at 3+", async () => {
    const arrays = {
      solo: [0, 0, 0, 1, 0],
      bloom: [0, 0, 0, 0, 1, 0],
      dok: [0, 0, 1, 0],
      dreyfus: [0, 0, 1, 0, 0],
    };
    const low = await resolveSkillsModel({ sessionCount: 2, probabilities: [arrays] });
    expect(low.status).toBe("insufficient_sessions");
    expect(low.min_sessions).toBe(3);
    const host = await requestV4SkillsModel({
      probabilities: [arrays, arrays, arrays],
    });
    expect(host?.status).toBe("ready");
    expect(host?.model_version).toBe("4.0.0");
    const ready = await resolveSkillsModel({
      sessionCount: 3,
      probabilities: [arrays, arrays, arrays],
    });
    expect(ready.status).toBe("ready");
    expect(ready.taxonomies?.some((row) => row.id === "solo")).toBe(true);
    const maps = {
      solo: { relational: 1 },
      bloom: { evaluate: 1 },
      dok: { strategic_thinking: 1 },
      dreyfus: { competent: 1 },
    };
    const rejected = await requestV4SkillsModel({
      probabilities: [maps, maps, maps],
    });
    expect(rejected).toBeNull();
    const converted = parseSkillsInput({ skills_input: maps });
    expect(converted?.solo).toEqual([0, 0, 0, 1, 0]);
    const fromLegacy = await resolveSkillsModel({
      sessionCount: 3,
      probabilities: [converted!, converted!, converted!],
    });
    expect(fromLegacy.status).toBe("ready");
  });

  it("renames low-confidence pills to Inconclusive", () => {
    const html = renderToStaticMarkup(
      createElement(FamilyTypeTrack, {
        family: {
          id: "solo",
          label: "SOLO",
          nearest: { id: "relational", label: "Relational", score: 0.3, confidence: 0.2, uncertain: true },
          types: [],
          uncertain: true,
        },
      }),
    );
    expect(html).toContain("Inconclusive");
    expect(html).not.toContain("(uncertain)");
  });

  it("exposes V4 fields on LTI and demo models", () => {
    const model = presentThreeReadingsFromLti(sampleLtiActivityResults());
    const ada = model.people.find((row) => row.displayName === "Ada Lovelace");
    expect(ada?.referenceProximity.cosine_similarity).toBe(0.58);
    expect(ada?.mentalModelMaturity?.value_band).toBe("coherent");
    expect(ada?.skillsModel.status).toBe("insufficient_sessions");
    const camPerson = model.people.find((row) => row.displayName === "cam");
    expect(camPerson?.skillsModel.status).toBe("ready");

    const group = presentHostedResultsDemoGroup("signed");
    const readings = presentThreeReadingsFromLti(group);
    const adaDemo = readings.people.find((row) => row.displayName === "Ada");
    const debDemo = readings.people.find((row) => row.displayName === "Deb");
    expect(adaDemo?.skillsModel.status).toBe("ready");
    expect(debDemo?.skillsModel.status).toBe("insufficient_sessions");
    const person = presentHostedResultsDemoPerson("signed", "deb");
    const html = renderToStaticMarkup(
      createElement(PersonRunsView, {
        displayName: person!.displayName,
        runs: person!.runs,
        skillsModel: person!.skillsModel,
      }),
    );
    expect(html).toContain("Unlocked at 3+ sessions (1/3)");
    expect(html).toContain("Mental Model Maturity");
    expect(html).toContain("Reference Proximity");
    expect(html).not.toContain("\u2014");
    expect(ada).toBeTruthy();
    expect(skillsModelUnlockCopy(unavailableSkillsModel(3))).toBe("Skills Model temporarily unavailable");
    const unavailableHtml = renderToStaticMarkup(
      createElement(SkillsModelUnlock, { reading: unavailableSkillsModel(4) }),
    );
    expect(unavailableHtml).toContain("Skills Model temporarily unavailable");
    expect(unavailableHtml).not.toContain("Unlocked at 3+ sessions");
  });
});
