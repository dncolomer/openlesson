---
name: visualization-ideas
description: Figures for Uncertain Systems knowledge-region results. Use with /skill.md field meanings. Three professor readings of the same proof-of-work catalog: distance to the uncertainty reference, how the work develops, and how the learner used AI.
---

# Uncertain Systems visualization ideas

Use this skill after you have loaded `/skill.md` and fetched region plus candidate payloads. Field meanings live there. This file is **how to draw** those fields, not a second schema.

Professors have **three use cases**, all built on the same proof-of-work catalog. Do not draw uncertainty clusters, behaviour clusters, cluster archetypes, cluster labels, cluster badges, or cluster charts.

Data you actually have:

- `GET /api/v3/knowledge-regions/{id}`: strategies, AI-use catalog, and `samples` (`identity`, `origin`, `point_kind`, `run_id`, `flow_id`). **No distances and no vectors.** Stored catalog keys such as `clusters` remain on the payload; do not plot them as learner types.
- `GET …/candidates/{candidate_id}`: `observations[].unsys.distance` (and `excess`, `steps`), `path`, `pairwise`. Same shape for simulated identities and real learners. Default Path model id is `flowcfg-v2.1-learned-d96` (`embedding_model_id`). Path / pairwise L2 is only comparable within one `model_id`. `unsys.*` does not depend on Path model. See **Path model versions** in `/skill.md`. Catalog keys such as `nearest_cluster_id` may still appear; do not plot them as learner types.
- `GET …/uncertainty-model`: reference tree vs walk, for a narrative next to the numbers.

Do not invent vectors. Do not treat nearness to an AI-use sample as a detection result. Each institution defines acceptable AI use.

## 1. Distance to the uncertainty reference (required)

**Answers:** How close is this walk to the professor's own uncertainty reference model? Classical distance. No learned model.

**Geometry:** a scatter or histogram of `observations[].unsys.distance`. Lower is closer to the reference. `0` is on the cheapest prepared edges. `null` is missing, not zero.

For a class, plot each learner's latest finite `unsys.distance`. For one person, plot `unsys.distance` over `created_at`.

**Table fallback:** identity, `unsys.distance`, `unsys.excess`, `unsys.steps`. The table is the accessible source of truth.

Companion: `get_knowledge_region_uncertainty_model` walk vs `reference`.

## 2. How the work develops (required)

**Answers:** How a learner's work develops over attempts, aligned to known taxonomies (SOLO, Bloom, Webb DOK, Dreyfus) in the product reading. The payload gives the trail, not a taxonomy badge.

Use `observations` already sorted by `created_at`. Line chart: x = `created_at`, y = `unsys.distance` (skip nulls). A second axis may show `path.segments[].l2` (movement in Path space between attempts). `path.span` is first-to-last Path L2.

Do not annotate points with stored catalog names. Do not draw a sector wheel.

## 3. How the learner used AI (required)

**Answers:** Whether the work sits near known AI-use patterns such as full outsourcing, a recall helper, or an operational helper.

Use `samples` with `point_kind: "ai_use"` as labeled comparison marks, plus human observations. Caption: this is how the learner used AI on the same catalog. It is **not** a misconduct detector.

The public candidate body does not include vectors, so you cannot recompute AI-use L2 from it.

## Other figures

### Professor class overview

**Answers:** Where the current group sits relative to the uncertainty reference.

1. `get_knowledge_region` for identities with `origin: "human"`.
2. For each distinct `identity`, `get_knowledge_region_candidate`.
3. A table of latest `unsys.distance` per identity. Optional histogram of those distances. Color/shape by protocol (`flow_id`) if the region has several.

### Individual learner progress over time

Same as **How the work develops**. Dual series only if you keep Path L2 on a **separate** axis from unsys.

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
