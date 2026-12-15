export const EMBEDDINGS_DECK_DIR = "/use-cases/embeddings-deck" as const;

export type EmbeddingsDeckSlide = {
  readonly src: string;
  readonly alt: string;
};

/** Static WebP pages of public/use-cases/embeddings-proof-of-work-deck.pdf */
export const EMBEDDINGS_DECK_SLIDES: readonly EmbeddingsDeckSlide[] = [
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-01.webp`,
    alt: "Slide 1 of 12. Title: What are embeddings for proof of work?",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-02.webp`,
    alt: "Slide 2 of 12. Words can be points on a map, with similar words sitting close together.",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-03.webp`,
    alt: "Slide 3 of 12. Directions on the map mean something too, shown with king, queen, man, and woman.",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-04.webp`,
    alt: "Slide 4 of 12. A movie can be a point too: sound, mood, pacing, and visuals squeezed into one point.",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-05.webp`,
    alt: "Slide 5 of 12. Similar films sit close together on the same map.",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-06.webp`,
    alt: "Slide 6 of 12. A student's proof of work on the canvas becomes one point, not just the final answer.",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-07.webp`,
    alt: "Slide 7 of 12. Work at a similar level sits close together on a map of concentric rings.",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-08.webp`,
    alt: "Slide 8 of 12. Once there is a map, you can look at one student, a class, compare people, and follow movement over time.",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-09.webp`,
    alt: "Slide 9 of 12. Simulated learners live on the same map as real work.",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-10.webp`,
    alt: "Slide 10 of 12. Everyone shares the same map: real students, experts, reference solutions, and simulated learners.",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-11.webp`,
    alt: "Slide 11 of 12. A real student's work sits on the map next to experts, reference solutions, and simulated learners.",
  },
  {
    src: `${EMBEDDINGS_DECK_DIR}/page-12.webp`,
    alt: "Slide 12 of 12. Closing: words, films, and proof of work use the same idea of putting things on a map.",
  },
] as const;
