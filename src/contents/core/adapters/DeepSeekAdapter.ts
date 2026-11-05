import type { PlatformRule } from "../../../services/manifest/types"
import {
  TemplateHighlighter,
  type TemplateVariableLocation
} from "../../helpers/TemplateHighlighter"
import {
  isTextareaOrInput,
  setInputSelectionRange
} from "../../helpers/gemini-selection"
import { BaseAdapter } from "./BaseAdapter"

export class DeepSeekAdapter extends BaseAdapter {
  readonly platformId = "deepseek"

  constructor(rule: PlatformRule | null = null) {
    super(rule)
  }

  override insertText(text: string, input?: HTMLElement | null): void {
    const el = input || this.findInput()
    if (!el) return
    super.insertText(text, el)
    if (isTextareaOrInput(el)) {
      const vars = TemplateHighlighter.findVariablesInText(text)
      if (vars.length > 0) {
        setInputSelectionRange(el, vars[0].innerStart, vars[0].innerEnd)
      }
    }
  }

  override applyVariableHighlights(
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
    }
  }
}

