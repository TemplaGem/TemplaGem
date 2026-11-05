import { isTextareaOrInput } from "../../helpers/gemini-selection"

export const TEMPLAGEM_ROOT_CONTAINER_ID = "templagem-gemini-root"

/**
 * Checks whether an element or event target belongs to the TemplaGem UI overlay.
 */
export function isTemplaGemRoot(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.id === TEMPLAGEM_ROOT_CONTAINER_ID ||
    Boolean(target.closest(`#${TEMPLAGEM_ROOT_CONTAINER_ID}`)) ||
    target.classList.contains("templagem-overlay")
  )
}

/**
 * Checks if an element is visible in the viewport or layout.
 * In JSDOM environments, getClientRects / offsetParent may be 0,
 * so we account for standard DOM properties and computed styles.
 */
export function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false
  if (isTemplaGemRoot(el)) return false

  if (typeof window !== "undefined") {
    const style = window.getComputedStyle(el)
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.opacity === "0"
    ) {
      return false
    }
  }

  // If in browser environment with layout, check bounding rect
  const rect = el.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) {
    // If offsetParent is null and not body/html/fixed, it's hidden (unless jsdom)
    if (el.offsetParent === null && el.style.position !== "fixed") {
      // In JSDOM offsetParent is always null, so check if display isn't none
      return el.style.display !== "none"
    }
  }

  return true
}

/**
 * Evaluates if a given node is an editable candidate element.
 */
export function isCandidateInput(el: HTMLElement): boolean {
  if (isTemplaGemRoot(el)) return false
  if (isTextareaOrInput(el)) {
    return el.type === "textarea" || el.type === "text" || !el.type
  }
  const isContentEditable =
    el.isContentEditable ||
    el.getAttribute("contenteditable") === "true" ||
    el.getAttribute("role") === "textbox"
  return isContentEditable
}
