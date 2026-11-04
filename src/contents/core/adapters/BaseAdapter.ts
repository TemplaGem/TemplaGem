import {
  resolvePlatformTheme,
  type ResolvedPlatformTheme
} from "../../../services/manifest/theme-utils"
import type { PlatformRule } from "../../../services/manifest/types"
import { insertTextIntoGeminiInput } from "../../gemini-input-sync"
import {
  getContentEditableSelectionOffsets,
  isTextareaOrInput,
  setCollapsedInputCursor,
  setContentEditableSelection,
  setInputSelectionRange
} from "../../gemini-selection"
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
    if (isTextareaOrInput(el)) {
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
    insertTextIntoGeminiInput(el, text)
  }

  getSelectionOffsets(
    input?: HTMLElement | null
  ): { start: number; end: number } | null {
    const el = input || this.findInput()
    if (!el) return null

    if (isTextareaOrInput(el)) {
      const start = el.selectionStart ?? 0
      const end = el.selectionEnd ?? 0
      return { start, end }
    }

    return getContentEditableSelectionOffsets(el)
  }

  setCursorOffset(offset: number, input?: HTMLElement | null): void {
    const el = input || this.findInput()
    if (!el) return

    if (isTextareaOrInput(el)) {
      setCollapsedInputCursor(el, offset)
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

    if (isTextareaOrInput(el)) {
      if (variables.length > 0) {
        const target =
          activeIndex >= 0 && activeIndex < variables.length
            ? variables[activeIndex]
            : variables[0]
        setInputSelectionRange(el, target.innerStart, target.innerEnd)
      }
      return
    }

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

