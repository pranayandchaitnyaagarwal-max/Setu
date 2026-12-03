// Counts shown on the landing page, derived from the same data the product
// actually ships. Nothing here is a marketing estimate: if a scheme guide,
// language or state is added, the hero numbers move with it.
import { guides } from './guideData'
import { INDIAN_STATES } from './india'
import { languageOptions } from './translations'

export const SITE_STATS = {
  schemes: guides.length,
  languages: languageOptions.length,
  states: INDIAN_STATES.length,
}
