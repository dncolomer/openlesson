/**
 * Activity authoring language options.
 * Keep this module as the editor's import surface so locale-list PRs
 * (pt-PT, pt-BR, …) only need to extend `lib/tutoring-languages.ts`.
 */
export {
  coerceSpokenLocale as coerceActivityEditorLocale,
  spokenLanguageNames as activityEditorLanguageNames,
  spokenLocales as activityEditorLocales,
  type SpokenLocale as ActivityEditorLocale,
} from "@/lib/tutoring-languages";
