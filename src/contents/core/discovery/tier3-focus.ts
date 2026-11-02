import { isCandidateInput, isElementVisible } from "./discovery-utils"

/**
 * Tier 3 Search: Focusin Event Capture.
 *
 * Tracks the most recently focused valid input candidate as a dynamic fallback
 * when selectors and static heuristics yield no results.
 */
export class Tier3FocusDiscovery {
  private static lastActiveInput: HTMLElement | null = null
  private static isListenerInitialized = false

  /**
   * Initializes global focusin capture listener (singleton).
   */
  static initFocusListener(): void {
    if (this.isListenerInitialized || typeof window === "undefined") {
      return
    }

    window.addEventListener(
      "focusin",
      (event: FocusEvent) => {
        const target = event.target
        if (target instanceof HTMLElement && isCandidateInput(target)) {
          this.lastActiveInput = target
        }
      },
      true
    )

    this.isListenerInitialized = true
  }

  /**
   * Returns the last active focused input if still connected and visible.
   */
  static findLastFocusedInput(): HTMLElement | null {
    if (
      this.lastActiveInput &&
      this.lastActiveInput.isConnected &&
      isElementVisible(this.lastActiveInput)
    ) {
      return this.lastActiveInput
    }

    return null
  }

  /**
   * Sets or retrieves the last active input (useful for inspections or testing).
   */
  static getLastActiveInput(): HTMLElement | null {
    return this.lastActiveInput
  }

  /**
   * Resets focus state for test isolation.
   */
  static reset(): void {
    this.lastActiveInput = null
  }
}

