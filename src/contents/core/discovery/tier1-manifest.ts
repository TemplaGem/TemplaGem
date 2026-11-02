import type { PlatformRule } from "../../../services/manifest/types"
import { isElementVisible, isTemplaGemRoot } from "./discovery-utils"

/**
 * Tier 1 Search: Manifest & Platform Rule Selectors.
 *
 * Checks explicit selectors provided in the active platform rule:
 * 1. Matching target against selectors (event-driven)
 * 2. Querying document for selectors (global document fallback)
 */
export class Tier1ManifestDiscovery {
  /**
   * Evaluates if an event target or its ancestor matches active platform rule selectors.
   */
  static findTargetByRule(
    target: HTMLElement,
    rule?: PlatformRule | null
  ): HTMLElement | null {
    if (!rule?.selectors?.input) {
      return null
    }

    for (const selector of rule.selectors.input) {
      const matched = target.closest<HTMLElement>(selector)
      if (matched && isElementVisible(matched) && !isTemplaGemRoot(matched)) {
        return matched
      }
    }

    return null
  }

  /**
   * Queries the document globally for any matching selector from the platform rule.
   */
  static findInDocument(rule?: PlatformRule | null): HTMLElement | null {
    if (!rule?.selectors?.input) {
      return null
    }

    for (const selector of rule.selectors.input) {
      const found = document.querySelector<HTMLElement>(selector)
      if (found && isElementVisible(found)) {
        return found
      }
    }

    return null
  }
}

