export const PROFESSORS_DECK_DIR = "/use-cases/professors-deck" as const;

export type UseCaseDeckSlide = {
  readonly src: string;
  readonly alt: string;
};

/** Static WebP pages of public/use-cases/professors-value-streams-deck.pdf */
export const PROFESSORS_DECK_SLIDES: readonly UseCaseDeckSlide[] = [
  {
    src: `${PROFESSORS_DECK_DIR}/page-01.webp`,
    alt: "Slide 1 of 12. Title: Three ways to see how your students work.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-02.webp`,
    alt: "Slide 2 of 12. Words can be points on a map, with similar words sitting close together.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-03.webp`,
    alt: "Slide 3 of 12. A student's work through a problem becomes one point on the same map.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-04.webp`,
    alt: "Slide 4 of 12. Three readings of the map: distance to your reference, a level map, and an AI-use map.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-05.webp`,
    alt: "Slide 5 of 12. The reference reading: how far each student's work sits from your own reference solution.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-06.webp`,
    alt: "Slide 6 of 12. The reference reading in practice: see the class, who needs attention, and which problems to revisit.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-07.webp`,
    alt: "Slide 7 of 12. How the work develops: a shared level map, with earlier levels on the outer rings.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-08.webp`,
    alt: "Slide 8 of 12. How the work develops in practice: follow the class by level through the course.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-09.webp`,
    alt: "Slide 9 of 12. How the learner used AI while solving, not only whether they used it.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-10.webp`,
    alt: "Slide 10 of 12. AI use in practice: a learning signal for teaching, not a verdict.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-11.webp`,
    alt: "Slide 11 of 12. The three readings side by side on one map.",
  },
  {
    src: `${PROFESSORS_DECK_DIR}/page-12.webp`,
    alt: "Slide 12 of 12. Closing: see how students work, not only what they hand in.",
  },
] as const;
