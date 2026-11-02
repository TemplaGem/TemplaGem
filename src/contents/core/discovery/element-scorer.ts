import { isCandidateInput, isElementVisible } from "./discovery-utils"

export const SCORING_WEIGHTS = {
  GEOMETRY_BOTTOM_VIEWPORT: 50,
  GEOMETRY_FALLBACK_JSDOM: 20,
  WIDTH_DESKTOP: 20,
  HEIGHT_PROMPT: 15,
  ROLE_TEXTBOX: 10,
  CONTENT_EDITABLE: 10,
  TEXTAREA_TAG: 10,
  ARIA_MULTILINE: 5,
  FORM_PARENT: 15,
  SUBMIT_BUTTON_NEARBY: 25,
  MINIMUM_PASSING_SCORE: 40
} as const

/**
 * Calculates heuristic score for an input candidate based on geometry,
 * dimensions, accessibility attributes, and DOM context.
 */
export function calculateElementScore(
  el: HTMLElement,
  viewportHeight: number = typeof window !== "undefined" &&
  window.innerHeight > 0
    ? window.innerHeight
    : 1000
): number {
  const rect = el.getBoundingClientRect()
  let score = 0

  // Geometry: prompt input is typically in bottom 35% of viewport
  if (rect.height > 0 && rect.bottom > 0) {
    const distFromBottomRatio = (viewportHeight - rect.bottom) / viewportHeight
    if (distFromBottomRatio >= -0.1 && distFromBottomRatio <= 0.35) {
      score += SCORING_WEIGHTS.GEOMETRY_BOTTOM_VIEWPORT
    }
  } else {
    // Fallback for tests/jsdom where rects may be 0
    score += SCORING_WEIGHTS.GEOMETRY_FALLBACK_JSDOM
  }

  // Dimensions
  if (rect.width > 250) {
    score += SCORING_WEIGHTS.WIDTH_DESKTOP
  }
  if (rect.height >= 20 && rect.height <= 400) {
    score += SCORING_WEIGHTS.HEIGHT_PROMPT
  }

  // Semantic / a11y tags
  if (el.getAttribute("role") === "textbox") {
    score += SCORING_WEIGHTS.ROLE_TEXTBOX
  }
  if (el.getAttribute("contenteditable") === "true" || el.isContentEditable) {
    score += SCORING_WEIGHTS.CONTENT_EDITABLE
  }
  if (el.tagName.toLowerCase() === "textarea") {
    score += SCORING_WEIGHTS.TEXTAREA_TAG
  }
  if (el.getAttribute("aria-multiline") === "true") {
    score += SCORING_WEIGHTS.ARIA_MULTILINE
  }

  // Form context and nearby submit button
  const formParent = el.closest("form, fieldset, [class*='composer']")
  if (formParent) {
    score += SCORING_WEIGHTS.FORM_PARENT
    const submitBtn = formParent.querySelector(
      'button[type="submit"], button[aria-label*="Send" i], [data-testid*="send" i], svg'
    )
    if (submitBtn) {
      score += SCORING_WEIGHTS.SUBMIT_BUTTON_NEARBY
    }
  }

  return score
}

/**
 * Autonomous scoring of candidate inputs based on viewport position,
 * dimensions, a11y attributes, and submit button proximity.
 */
export function scoreCandidateInputs(
  customCandidates?: HTMLElement[]
): HTMLElement | null {
  if (typeof document === "undefined") return null

  const rawCandidates =
    customCandidates ??
    Array.from(
      document.querySelectorAll<HTMLElement>(
        '[contenteditable="true"], [role="textbox"], textarea, rich-textarea'
      )
    )

  const candidates = rawCandidates.filter((el) => {
    if (el.tagName.toLowerCase() === "rich-textarea") {
      const inner = el.querySelector<HTMLElement>('[contenteditable="true"]')
      return Boolean(inner && isElementVisible(inner))
    }
    return isCandidateInput(el) && isElementVisible(el)
  })

  if (candidates.length === 0) return null

  const viewportHeight =
    typeof window !== "undefined" && window.innerHeight > 0
      ? window.innerHeight
      : 1000

  let bestElement: HTMLElement | null = null
  let maxScore = -1

  for (let el of candidates) {
    if (el.tagName.toLowerCase() === "rich-textarea") {
      const inner = el.querySelector<HTMLElement>('[contenteditable="true"]')
      if (inner) el = inner
    }

    const score = calculateElementScore(el, viewportHeight)

    if (score > maxScore) {
      maxScore = score
      bestElement = el
    }
  }

  return maxScore >= SCORING_WEIGHTS.MINIMUM_PASSING_SCORE ? bestElement : null
}
