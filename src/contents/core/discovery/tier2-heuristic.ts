import {
  isCandidateInput,
  isElementVisible,
  isTemplaGemRoot
} from "./discovery-utils"
import { scoreCandidateInputs } from "./element-scorer"

const WRAPPER_CONTAINER_SELECTORS =
  "rich-textarea, .chat-input-container, .input-area, .composer, .chat-input-wrapper"
const EDITABLE_INPUT_SELECTORS =
  '[contenteditable="true"], [role="textbox"], textarea'

/**
 * Tier 2 Search: Autonomous Heuristic & a11y Discovery.
 *
 * Discovers input candidates without hardcoded platform selectors:
 * 1. Checks wrapper containers, candidate editable elements, and closest editables for event targets
 * 2. Runs candidate scoring pipeline across viewport geometry and semantics for global search
 */
export class Tier2HeuristicDiscovery {
  /**
   * Resolves target element against universal container wrapper and editable heuristics.
   */
  static findTargetByHeuristics(target: HTMLElement): HTMLElement | null {
    // 1. Target is an input wrapper container (e.g. rich-textarea, .chat-input-container)
    if (target.matches(WRAPPER_CONTAINER_SELECTORS)) {
      const editable = target.querySelector<HTMLElement>(
        EDITABLE_INPUT_SELECTORS
      )
      if (
        editable &&
        isElementVisible(editable) &&
        !isTemplaGemRoot(editable)
      ) {
        return editable
      }
    }

    // 2. Target itself is an editable input candidate
    if (isCandidateInput(target) && isElementVisible(target)) {
      return target
    }

    // 3. Target is inside an editable input candidate
    const closestEditable = target.closest<HTMLElement>(
      EDITABLE_INPUT_SELECTORS
    )
    if (
      closestEditable &&
      isElementVisible(closestEditable) &&
      !isTemplaGemRoot(closestEditable)
    ) {
      return closestEditable
    }

    return null
  }

  /**
   * Discovers the best matching input in the document using autonomous heuristic scoring.
   */
  static findInDocument(): HTMLElement | null {
    return scoreCandidateInputs()
  }
}
