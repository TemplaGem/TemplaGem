import {
  resolvePlatformTheme,
  type ResolvedPlatformTheme
} from "../../../services/manifest/theme-utils"
import type { PlatformRule } from "../../../services/manifest/types"
import { setNativeInputValue } from "../../gemini-input-sync"
import {
  getContentEditableSelectionOffsets,
  setContentEditableSelection
} from "../../gemini-selection"
import { resetModifiedTemplateVariables } from "../../gemini-template-state"
import {
  TemplateHighlighter,
  type TemplateVariableLocation
} from "../../TemplateHighlighter"
import { DiscoveryEngine } from "../discovery-engine"
import type { ChatInputAdapter } from "../types"

export abstract class BaseAdapter implements ChatInputAdapter {
  abstract readonly platformId: string
  readonly rule: PlatformRule | null

  constructor(rule: PlatformRule | null = null) {
    this.rule = rule
  }

  getThemeTokens(isDark: boolean = false): ResolvedPlatformTheme {
    return resolvePlatformTheme(this.rule, isDark)
  }

  findInput(target?: EventTarget | null): HTMLElement | null {
    return DiscoveryEngine.findInput(target, this.rule)
  }

  findContainer(input?: HTMLElement | null): HTMLElement | null {
    const el = input || this.findInput()
    return DiscoveryEngine.findContainer(el, this.rule)
  }

  findSubmitButton(input?: HTMLElement | null): HTMLElement | null {
    const el = input || this.findInput()
    return DiscoveryEngine.findSubmitButton(el, this.rule)
  }

  getText(input?: HTMLElement | null): string {
    const el = input || this.findInput()
    if (!el) return ""
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      return el.value
    }
    return el.innerText ?? el.textContent ?? ""
  }

  setText(text: string, input?: HTMLElement | null): void {
    const el = input || this.findInput()
    if (!el) return
    this.insertText(text, el)
  }

  insertText(text: string, input?: HTMLElement | null): void {
    const el = input || this.findInput()
    if (!el) return

    el.focus()
    resetModifiedTemplateVariables()

    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      setNativeInputValue(el, text)
    } else {
      // ContentEditable editor (ChatGPT, Claude, ProseMirror, etc.)
      try {
        if (typeof window !== "undefined" && window.getSelection) {
          const selection = window.getSelection()
          const range = document.createRange()
          range.selectNodeContents(el)
          selection?.removeAllRanges()
          selection?.addRange(range)
        }

        let inserted = false
        if (typeof document !== "undefined" && document.execCommand) {
          inserted = document.execCommand("insertText", false, text)
        }

        if (!inserted) {
          const beforeInputEvt =
            typeof InputEvent === "function"
              ? new InputEvent("beforeinput", {
                  bubbles: true,
                  cancelable: true,
                  inputType: "insertText",
                  data: text
                })
              : new Event("beforeinput", { bubbles: true })
          el.dispatchEvent(beforeInputEvt)
          el.textContent = text
        }

        const inputEvt =
          typeof InputEvent === "function"
            ? new InputEvent("input", {
                bubbles: true,
                cancelable: true,
                inputType: "insertText",
                data: text
              })
            : new Event("input", { bubbles: true })
        el.dispatchEvent(inputEvt)
        el.dispatchEvent(new Event("change", { bubbles: true }))
      } catch {
        el.textContent = text
        el.dispatchEvent(new Event("input", { bubbles: true }))
      }
    }

    const variables = TemplateHighlighter.findVariablesInText(text)
    if (variables.length > 0) {
      this.applyVariableHighlights(variables, el, 0)
      const firstVar = variables[0]
      this.setCursorOffset(firstVar.innerStart, el)
    }
  }

  getSelectionOffsets(
    input?: HTMLElement | null
  ): { start: number; end: number } | null {
    const el = input || this.findInput()
    if (!el) return null

    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      const start = el.selectionStart ?? 0
      const end = el.selectionEnd ?? 0
      return { start, end }
    }

    return getContentEditableSelectionOffsets(el)
  }

  setCursorOffset(offset: number, input?: HTMLElement | null): void {
    const el = input || this.findInput()
    if (!el) return

    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      el.focus()
      el.setSelectionRange(offset, offset)
      return
    }

    setContentEditableSelection(el, offset, offset)
  }

  applyVariableHighlights(
    variables: TemplateVariableLocation[],
    input?: HTMLElement | null,
    activeIndex: number = -1
  ): void {
    const el = input || this.findInput()
    if (!el) return

    // Prefer non-destructive CSS Custom Highlight API
    const applied = TemplateHighlighter.applyCustomHighlights(
      el,
      variables,
      activeIndex
    )
    if (!applied && el.isContentEditable) {
      // Fallback for environments lacking CSS.highlights
      TemplateHighlighter.applyHighlightClasses(el)
    }
  }

  clearVariableHighlights(input?: HTMLElement | null): void {
    TemplateHighlighter.clearCustomHighlights()
    const el = input || this.findInput()
    if (el) {
      TemplateHighlighter.removeHighlightClasses(el)
    }
  }
}

