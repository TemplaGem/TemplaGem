import type { PlatformRule } from "../../../services/manifest/types"

/**
 * Discovers input wrapper container elements and submit buttons for popover anchoring and prompt submission.
 */
export class ContainerDiscovery {
  /**
   * Finds the container surrounding the input element (for anchoring popovers).
   */
  static findContainer(
    input: HTMLElement | null,
    rule?: PlatformRule | null
  ): HTMLElement | null {
    if (!input) return null

    if (rule?.selectors?.container) {
      for (const selector of rule.selectors.container) {
        const matched = input.closest<HTMLElement>(selector)
        if (matched) return matched
      }
    }

    // Universal heuristics for prompt container
    const parentContainer = input.closest<HTMLElement>(
      "form, fieldset, [class*='composer'], [class*='input-container'], [class*='input-area']"
    )
    if (parentContainer) return parentContainer

    return input.parentElement || input
  }

  /**
   * Finds the submit / send prompt button near the input.
   */
  static findSubmitButton(
    input: HTMLElement | null,
    rule?: PlatformRule | null
  ): HTMLElement | null {
    const container = this.findContainer(input, rule) || document.body

    if (rule?.selectors?.submitButton) {
      for (const selector of rule.selectors.submitButton) {
        const btn = container.querySelector<HTMLElement>(selector)
        if (btn) return btn
      }
    }

    // Generic heuristic search for submit buttons
    const candidates = Array.from(
      container.querySelectorAll<HTMLElement>(
        'button[type="submit"], button[data-testid*="send" i], button[aria-label*="Send" i], button[aria-label*="Отправить" i], [role="button"][aria-label*="Send" i]'
      )
    )

    return candidates[0] || null
  }
}

