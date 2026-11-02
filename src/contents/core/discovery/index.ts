import type { PlatformRule } from "../../../services/manifest/types"
import { ContainerDiscovery } from "./container-discovery"
import {
  isCandidateInput,
  isElementVisible,
  isTemplaGemRoot,
  TEMPLAGEM_ROOT_CONTAINER_ID
} from "./discovery-utils"
import {
  calculateElementScore,
  scoreCandidateInputs,
  SCORING_WEIGHTS
} from "./element-scorer"
import { Tier1ManifestDiscovery } from "./tier1-manifest"
import { Tier2HeuristicDiscovery } from "./tier2-heuristic"
import { Tier3FocusDiscovery } from "./tier3-focus"

export {
  TEMPLAGEM_ROOT_CONTAINER_ID,
  isTemplaGemRoot,
  isElementVisible,
  isCandidateInput,
  SCORING_WEIGHTS,
  calculateElementScore,
  scoreCandidateInputs,
  Tier1ManifestDiscovery,
  Tier2HeuristicDiscovery,
  Tier3FocusDiscovery,
  ContainerDiscovery
}

/**
 * DiscoveryEngine orchestrates the 3-tier cascading discovery pipeline:
 * - Tier 1: Platform rule / manifest selectors
 * - Tier 2: Autonomous heuristic & a11y scoring
 * - Tier 3: Focusin event capture fallback
 */
export class DiscoveryEngine {
  /**
   * Initializes focus tracking for Tier 3 discovery.
   */
  static initFocusListener(): void {
    Tier3FocusDiscovery.initFocusListener()
  }

  /**
   * Evaluates if a given node is an editable candidate element.
   */
  static isCandidateInput(el: HTMLElement): boolean {
    return isCandidateInput(el)
  }

  /**
   * Finds the chat input element using the 3-tier discovery pipeline.
   *
   * When `target` is provided (e.g. from click/focus event):
   * Strictly verifies whether `target` IS or is INSIDE the chat input.
   * NEVER searches the document globally for a target click, returning null for clicks elsewhere!
   *
   * When `target` is omitted/null:
   * Performs a global document query (rule selectors -> heuristic scoring -> last focus).
   */
  static findInput(
    target?: EventTarget | null,
    rule?: PlatformRule | null
  ): HTMLElement | null {
    this.initFocusListener()

    if (target && isTemplaGemRoot(target)) {
      return null
    }

    // --- CASE A: Checking a specific event target (click or focus) ---
    if (target instanceof HTMLElement) {
      // 1. Tier 1: Target direct or closest ancestor match from rule selectors
      const tier1Match = Tier1ManifestDiscovery.findTargetByRule(target, rule)
      if (tier1Match) {
        return tier1Match
      }

      // 2. Tier 2: Target heuristic resolution (wrapper container, direct candidate, closest editable)
      const tier2Match = Tier2HeuristicDiscovery.findTargetByHeuristics(target)
      if (tier2Match) {
        return tier2Match
      }

      // Target was clicked, and it is NOT an input. Return null to avoid false triggers!
      return null
    }

    // --- CASE B: Global document search when target is omitted / null ---
    // 1. Tier 1: Query selectors from active platform rule
    const tier1DocumentMatch = Tier1ManifestDiscovery.findInDocument(rule)
    if (tier1DocumentMatch) {
      return tier1DocumentMatch
    }

    // 2. Tier 2: Heuristic geometric & a11y scoring across document
    const tier2DocumentMatch = Tier2HeuristicDiscovery.findInDocument()
    if (tier2DocumentMatch) {
      return tier2DocumentMatch
    }

    // 3. Tier 3: Focusin capture fallback
    const tier3Match = Tier3FocusDiscovery.findLastFocusedInput()
    if (tier3Match) {
      return tier3Match
    }

    return null
  }

  /**
   * Finds the container surrounding the input element (for anchoring popovers).
   */
  static findContainer(
    input: HTMLElement | null,
    rule?: PlatformRule | null
  ): HTMLElement | null {
    return ContainerDiscovery.findContainer(input, rule)
  }

  /**
   * Finds the submit / send prompt button near the input.
   */
  static findSubmitButton(
    input: HTMLElement | null,
    rule?: PlatformRule | null
  ): HTMLElement | null {
    return ContainerDiscovery.findSubmitButton(input, rule)
  }

  /**
   * Autonomous scoring of candidate inputs based on viewport position,
   * dimensions, a11y attributes, and submit button proximity.
   */
  static scoreCandidateInputs(): HTMLElement | null {
    return scoreCandidateInputs()
  }

  /**
   * Resets internal state for test isolation.
   */
  static reset(): void {
    Tier3FocusDiscovery.reset()
  }
}
