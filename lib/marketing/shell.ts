/**
 * Shared public-marketing column. Homepage and product pages share this
 * so large screens have generous breathing room without stretching copy
 * edge-to-edge, and phones keep a clean gutter. Dashboard chrome does not use this.
 */
export const MARKETING_SHELL =
  "relative z-10 mx-auto w-full max-w-[82rem] px-5 sm:px-8 xl:px-10";

export const MARKETING_SHELL_INNER =
  "mx-auto w-full max-w-[82rem] px-5 sm:px-8 xl:px-10";

/** Dark museum plinth behind object-contain marketing stills. */
export const MARKETING_MEDIA_FILL_CLASS = "bg-[#0e0f11]";

/** Tall stage so 16:9 diagrams render large instead of letterboxing in a short cell. */
export const MARKETING_MEDIA_STAGE_CLASS =
  "relative min-h-[20rem] flex-1 sm:min-h-[26rem] lg:min-h-[30rem] xl:min-h-[34rem]";
