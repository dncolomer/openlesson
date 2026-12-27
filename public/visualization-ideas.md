---
name: visualization-ideas
description: Figures for Uncertain Systems knowledge-region results. Use with /skill.md field meanings. Four professor readings from proof-of-work embeddings: Reference Proximity, Mental Model Maturity, Skills, and AI use.
---

# Uncertain Systems visualization ideas

Use this skill after you have loaded `/skill.md` and fetched class readings (`get_protocol_class_readings`). Field meanings live there. This file is **how to draw** those fields, not a second schema.

Professors have **four readings**, all built on the same proof-of-work catalog. Do not draw uncertainty clusters, behaviour clusters, cluster archetypes, cluster labels, cluster badges, or cluster charts.

Data you actually have:

- `GET /api/v3/protocols/{protocol_id}/readings`: class-level Reference Proximity, Mental Model Maturity, Skills, and AI use from stored service fields.
- `GET /api/v3/knowledge-regions/{id}`: protocols and `samples` (`identity`, `origin`, `point_kind`, `run_id`, `flow_id`). **No distances and no vectors.** Public v3 does not return `clusters`.
- Leftover REST `GET …/candidates/{candidate_id}`: `observations[].unsys.distance` (and `excess`, `steps`), `path`, `pairwise`. Same shape for simulated identities and real learners. Default Path model id is `flowcfg-v2.1-learned-d96` (`embedding_model_id`). Path / pairwise L2 is only comparable within one `model_id`. `unsys.*` does not depend on Path model. See **Path model versions** in `/skill.md`. Public v3 does not return `nearest_cluster_id`. Prefer `get_protocol_class_readings`.
- `GET /api/v3/protocols/{protocol_id}/uncertainty-tree`: service-generated tree for display. Professors do not build or edit it.

Do not invent vectors. Do not treat nearness to an AI-use sample as a detection result. Each institution defines acceptable AI use.

## 1. Reference Proximity (required)

**Answers:** Distance to the reference embeddings, and Uncertainty reduction (how efficiently the student reduces uncertainty compared with the expected path, from active inference).

**Geometry:** a scatter or histogram of `observations[].unsys.distance` for Uncertainty reduction. Lower is closer to the expected path. `0` is on the cheapest prepared edges. `null` is missing, not zero.

For a class, plot each learner's latest finite `unsys.distance`. For one person, plot `unsys.distance` over `created_at`.

**Table fallback:** identity, `unsys.distance`, `unsys.excess`, `unsys.steps`. The table is the accessible source of truth.

Companion: `get_protocol_uncertainty_tree`.

## 2. Mental Model Maturity (required)

**Answers:** How complete the person's model of the problem is. `mental_model_maturity.value` is on `[0, 1]`. Display `mental_model_maturity.value_band`, never `band`. Use the stored `value_band` when it is present. If you only have `value`, pick the band the app uses: Uncertain (0 to 0.25), Partial (0.25 to 0.5), Connected (0.5 to 0.75), Coherent (0.75 to 1). Optional `definition` restates that band.

**Geometry:** a stacked bar or histogram of people by `value_band`. Keep a table of identity, `value`, and `value_band` as the accessible source of truth.

For a class, plot each person's latest `value_band`. For one person, plot `value` over time if several runs exist, and label each point with `value_band`.

## 3. Skills (required)

**Answers:** The Skills reading, aligned to known taxonomies (SOLO, Bloom, Webb DOK, Dreyfus). The payload gives the trail, not a taxonomy badge.

Use `observations` already sorted by `created_at`. Line chart: x = `created_at`, y = `unsys.distance` (skip nulls). A second axis may show `path.segments[].l2` (movement in Path space between attempts). `path.span` is first-to-last Path L2.

Do not annotate points with stored catalog names. Do not draw a sector wheel.

## 4. AI use (required)

**Answers:** The AI use reading. Whether the work sits near known AI-use patterns such as full outsourcing, a recall helper, or an operational helper.

Use `samples` with `point_kind: "ai_use"` as labeled comparison marks, plus human observations. Caption: this is AI use on the same catalog. It is **not** a misconduct detector.

The public candidate body does not include vectors, so you cannot recompute AI-use L2 from it.

## Other figures

### Professor class overview

**Answers:** Where the current group sits on Reference Proximity.

1. `get_protocol_class_readings` for class-level Reference Proximity, Mental Model Maturity, Skills, and AI use.
2. Optional: `get_knowledge_region` for identities with `origin: "human"`.
3. A table of latest `unsys.distance` per identity. Optional histogram of those distances. Color/shape by protocol (`flow_id`) if the region has several.

### Individual learner progress over time

Same as **Skills**. Dual series only if you keep Path L2 on a **separate** axis from unsys.

### Distance distributions / histograms

Histograms (or ECDFs) of `unsys.distance`, faceted by `point_kind`. Mark the median. Cap or bin outliers above the 95th percentile of the **current view**; still list those ids in the table.

### Small multiples per assignment

One small reference-distance chart per `flow_id` in the region’s `protocols`. Shared y scale: **one** max finite `unsys.distance` across all multiples. Title each with the protocol name.

## Shared notes

**Normalization.** Unsys axes are min–max of finite `unsys.distance` **in the current figure** (class, person, or assignment). Do not mix regions on one scale. Unsys is Path-model-independent. **Do not** mix path or pairwise L2 across `model_id` on the same axis. Pick `model_versions` rows that share one `model_id`.

**Ties.** Equal unsys distances share a y value.

**Outliers.** Prefer percentile caps on display axes; never drop the row from the table. `null` unsys is missing, not zero.

**Accessibility.** Every figure has a table of the same rows. Do not encode group only with color. State “lower = closer to the Uncertain Systems reference uncertainty model.”

**Empty `observations`** is “not in this region,” not a mark at the origin.

**What not to draw.** No cluster wheel. No cluster heatmap. No cluster badges or labels. No “AI %” gauge. No red/green pass fail from L2. No hidden embedding coordinates. No claim that proximity to `ai_use_clusters` is misconduct.
