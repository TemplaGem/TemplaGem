import { hasTemplateVariables } from "../../utils/template"
import { DiscoveryEngine } from "../core/discovery-engine"
import {
  CHAT_INPUT_SELECTOR,
  findChatInput,
  isChatSendButton,
  TEMPLAGEM_ROOT_CONTAINER_ID
} from "./chat-elements"
import {
  cleanTemplateBracketsInInput,
  dispatchInputEvent,
  setNativeInputValue
} from "./chat-input-sync"
import {
  getChatInputText,
  getInputSelectionOffsets,
  isTextareaOrInput,
  setCollapsedInputCursor,
  setContentEditableSelection
} from "./chat-selection"
import {
  isVariableModified,
  jumpToNextTemplateVariable,
  modifiedVariableIndices
} from "./chat-template-state"
import { TemplateHighlighter } from "./TemplateHighlighter"

/**
 * Intercepts send triggers (click, mousedown, pointerdown) to strip template brackets
 * across all input elements (Gemini, ChatGPT, Claude, DeepSeek, Generic) before the message is sent.
 */
export function handleChatSendTrigger(
  event: Event,
  explicitInput: HTMLElement | null = null
): boolean {
  const target = event.target
  if (
    target instanceof Element &&
    (target.closest(`#${TEMPLAGEM_ROOT_CONTAINER_ID}`) ||
      target.closest('[role="dialog"][aria-label*="TemplaGem" i]') ||
      target.closest('[class*="popover"]'))
  ) {
    return false
  }

  const isSubmitBtn =
    isChatSendButton(target) ||
    (target instanceof Element &&
      Boolean(
        target.closest(
          'button[type="submit"], [data-testid*="send" i], [aria-label*="send" i], [aria-label*="отправ" i], [aria-label*="发送" i], [class*="send" i], button:has(svg), div[role="button"]:has(svg)'
        )
      )) ||
    (explicitInput &&
      DiscoveryEngine.findSubmitButton(explicitInput)?.contains(target as Node))

  if (isSubmitBtn) {
    let anyCleaned = false

    if (explicitInput && cleanTemplateBracketsInInput(explicitInput)) {
      anyCleaned = true
    }

    if (typeof document !== "undefined") {
      const inputs = document.querySelectorAll<HTMLElement>(CHAT_INPUT_SELECTOR)
      inputs.forEach((inp) => {
        if (cleanTemplateBracketsInInput(inp)) {
          anyCleaned = true
        }
      })

      if (
        document.activeElement instanceof HTMLElement &&
        cleanTemplateBracketsInInput(document.activeElement)
      ) {
        anyCleaned = true
      }

      const discovered = DiscoveryEngine.findInput()
      if (discovered && cleanTemplateBracketsInInput(discovered)) {
        anyCleaned = true
      }
    }

    return anyCleaned
  }
  return false
}

/**
 * Intercepts user typing inside an unmodified template variable.
 * Erases the placeholder variable name immediately as soon as the user starts
 * typing their own value, replacing it with the typed character or clearing on Backspace/Delete.
 */
export function handleTemplateVariableTyping(
  inputElement: HTMLElement,
  event: KeyboardEvent,
  isPrintable: boolean,
  isBackspaceOrDelete: boolean
): boolean {
  // Method 1: ContentEditable DOM span (.ph-template-variable)
  if (typeof window !== "undefined") {
    const selection = window.getSelection()
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0)
      const node = range.startContainer
      let span: HTMLElement | null = null
      if (node instanceof HTMLElement) {
        span = node.classList.contains(TemplateHighlighter.VARIABLE_CLASS)
          ? node
          : node.closest<HTMLElement>(`.${TemplateHighlighter.VARIABLE_CLASS}`)
      } else if (node.parentElement) {
        span = node.parentElement.closest<HTMLElement>(
          `.${TemplateHighlighter.VARIABLE_CLASS}`
        )
      }

      // Check if active variable class is present in input
      if (!span) {
        const activeSpan = inputElement.querySelector<HTMLElement>(
          `.${TemplateHighlighter.ACTIVE_CLASS}`
        )
        if (
          activeSpan &&
          activeSpan.getAttribute("data-ph-modified") !== "true"
        ) {
          span = activeSpan
        }
      }

      if (span && inputElement.contains(span)) {
        if (span.getAttribute("data-ph-modified") === "true") {
          return false
        }

        span.setAttribute("data-ph-modified", "true")

        if (isBackspaceOrDelete) {
          event.preventDefault()
          event.stopPropagation()
          span.textContent = "{{}}"
          if (span.firstChild) {
            const newRange = document.createRange()
            newRange.setStart(span.firstChild, 2)
            newRange.setEnd(span.firstChild, 2)
            selection.removeAllRanges()
            selection.addRange(newRange)
          }
          dispatchInputEvent(inputElement, "")
          return true
        }

        if (isPrintable) {
          event.preventDefault()
          event.stopPropagation()
          const char = event.key
          span.textContent = `{{${char}}}`
          if (span.firstChild) {
            const newRange = document.createRange()
            newRange.setStart(span.firstChild, 2 + char.length)
            newRange.setEnd(span.firstChild, 2 + char.length)
            selection.removeAllRanges()
            selection.addRange(newRange)
          }
          dispatchInputEvent(inputElement, char)
          return true
        }
      }
    }
  }

  // Method 2: Textarea / Input or fallback
  const text = getChatInputText(inputElement)
  const vars = TemplateHighlighter.findVariablesInText(text)
  if (vars.length === 0) return false

  const selection = getInputSelectionOffsets(inputElement)
  if (!selection) return false

  const currentVar = vars.find(
    (v) =>
      (selection.start >= v.fullStart && selection.start <= v.fullEnd) ||
      (selection.end >= v.fullStart && selection.end <= v.fullEnd)
  )

  if (!currentVar) return false

  if (modifiedVariableIndices.has(currentVar.index)) {
    return false
  }

  modifiedVariableIndices.add(currentVar.index)

  if (isTextareaOrInput(inputElement)) {
    if (isBackspaceOrDelete) {
      event.preventDefault()
      event.stopPropagation()
      const before = text.slice(0, currentVar.fullStart)
      const after = text.slice(currentVar.fullEnd)
      setNativeInputValue(inputElement, before + "{{}}" + after)
      const newCursorPos = currentVar.fullStart + 2
      setCollapsedInputCursor(inputElement, newCursorPos)
      return true
    }

    if (isPrintable) {
      event.preventDefault()
      event.stopPropagation()
      const char = event.key
      const before = text.slice(0, currentVar.fullStart)
      const after = text.slice(currentVar.fullEnd)
      setNativeInputValue(inputElement, before + `{{${char}}}` + after)
      const newCursorPos = currentVar.fullStart + 2 + char.length
      setCollapsedInputCursor(inputElement, newCursorPos)
      return true
    }
  } else {
    // Contenteditable fallback (e.g. ProseMirror / ChatGPT / Claude / Quill)
    event.preventDefault()
    event.stopPropagation()

    const char = isBackspaceOrDelete ? "" : event.key
    const replacement = isBackspaceOrDelete ? "{{}}" : `{{${char}}}`
    const newCursorPos =
      currentVar.fullStart + 2 + (isBackspaceOrDelete ? 0 : char.length)

    let execSuccess = false
    try {
      inputElement.focus()
      const selected = setContentEditableSelection(
        inputElement,
        currentVar.fullStart,
        currentVar.fullEnd
      )
      if (
        selected &&
        typeof document !== "undefined" &&
        typeof document.execCommand === "function"
      ) {
        execSuccess = document.execCommand("insertText", false, replacement)
      }
    } catch {
      execSuccess = false
    }

    if (!execSuccess) {
      const before = text.slice(0, currentVar.fullStart)
      const after = text.slice(currentVar.fullEnd)
      const newText = before + replacement + after
      const paragraph = inputElement.querySelector("p")
      const targetContainer = paragraph ?? inputElement
      targetContainer.textContent = newText
    }

    setCollapsedInputCursor(inputElement, newCursorPos)
    dispatchInputEvent(inputElement, char)

    const updatedText = getChatInputText(inputElement)
    const updatedVars = TemplateHighlighter.findVariablesInText(updatedText)
    TemplateHighlighter.applyCustomHighlights(
      inputElement,
      updatedVars,
      currentVar.index
    )
    return true
  }

  return false
}

/**
 * Intercepts paste events inside an unmodified template variable.
 * Replaces the placeholder variable name immediately with the pasted text.
 */
export function handleChatTemplatePaste(event: ClipboardEvent): boolean {
  const target = event.target
  if (!(target instanceof HTMLElement)) return false
  const inputElement = target.closest<HTMLElement>(CHAT_INPUT_SELECTOR)
  if (!inputElement) return false

  const pastedText = event.clipboardData?.getData("text")
  if (!pastedText) return false

  if (typeof window !== "undefined") {
    const selection = window.getSelection()
    if (selection && selection.rangeCount > 0) {
      const node = selection.getRangeAt(0).startContainer
      const span =
        node instanceof Element
          ? node.closest<HTMLElement>(`.${TemplateHighlighter.VARIABLE_CLASS}`)
          : node.parentElement?.closest<HTMLElement>(
              `.${TemplateHighlighter.VARIABLE_CLASS}`
            )

      if (
        span &&
        inputElement.contains(span) &&
        span.getAttribute("data-ph-modified") !== "true"
      ) {
        event.preventDefault()
        event.stopPropagation()
        span.setAttribute("data-ph-modified", "true")
        span.textContent = `{{${pastedText}}}`
        if (span.firstChild) {
          const newRange = document.createRange()
          newRange.setStart(span.firstChild, 2 + pastedText.length)
          newRange.setEnd(span.firstChild, 2 + pastedText.length)
          selection.removeAllRanges()
          selection.addRange(newRange)
        }
        dispatchInputEvent(inputElement, pastedText)
        return true
      }
    }
  }

  if (isTextareaOrInput(inputElement)) {
    const text = inputElement.value
    const vars = TemplateHighlighter.findVariablesInText(text)
    const start = inputElement.selectionStart ?? 0
    const end = inputElement.selectionEnd ?? 0
    const currentVar = vars.find(
      (v) =>
        (start >= v.fullStart && start <= v.fullEnd) ||
        (end >= v.fullStart && end <= v.fullEnd)
    )

    if (currentVar && !modifiedVariableIndices.has(currentVar.index)) {
      event.preventDefault()
      event.stopPropagation()
      modifiedVariableIndices.add(currentVar.index)
      const before = text.slice(0, currentVar.fullStart)
      const after = text.slice(currentVar.fullEnd)
      setNativeInputValue(inputElement, before + `{{${pastedText}}}` + after)
      const newPos = currentVar.fullStart + 2 + pastedText.length
      setCollapsedInputCursor(inputElement, newPos)
      return true
    }
  } else {
    // Contenteditable fallback paste (ProseMirror / ChatGPT / Claude)
    const text = getChatInputText(inputElement)
    const vars = TemplateHighlighter.findVariablesInText(text)
    const selection = getInputSelectionOffsets(inputElement)
    if (selection) {
      const currentVar = vars.find(
        (v) =>
          (selection.start >= v.fullStart && selection.start <= v.fullEnd) ||
          (selection.end >= v.fullStart && selection.end <= v.fullEnd)
      )

      if (currentVar && !modifiedVariableIndices.has(currentVar.index)) {
        event.preventDefault()
        event.stopPropagation()
        modifiedVariableIndices.add(currentVar.index)
        const replacement = `{{${pastedText}}}`
        const newPos = currentVar.fullStart + 2 + pastedText.length

        let execSuccess = false
        try {
          inputElement.focus()
          const selected = setContentEditableSelection(
            inputElement,
            currentVar.fullStart,
            currentVar.fullEnd
          )
          if (
            selected &&
            typeof document !== "undefined" &&
            typeof document.execCommand === "function"
          ) {
            execSuccess = document.execCommand("insertText", false, replacement)
          }
        } catch {
          execSuccess = false
        }

        if (!execSuccess) {
          const before = text.slice(0, currentVar.fullStart)
          const after = text.slice(currentVar.fullEnd)
          const newText = before + replacement + after
          const paragraph = inputElement.querySelector("p")
          const targetContainer = paragraph ?? inputElement
          targetContainer.textContent = newText
        }

        setCollapsedInputCursor(inputElement, newPos)
        dispatchInputEvent(inputElement, pastedText)

        const updatedText = getChatInputText(inputElement)
        const updatedVars = TemplateHighlighter.findVariablesInText(updatedText)
        TemplateHighlighter.applyCustomHighlights(
          inputElement,
          updatedVars,
          currentVar.index
        )
        return true
      }
    }
  }

  return false
}

/**
 * Handles keyboard navigation (ArrowLeft, ArrowRight, Tab, Shift+Tab),
 * automatic erasure of placeholder names on typing,
 * and bracket stripping when Enter (plain, Cmd+Enter, or Ctrl+Enter) is pressed to submit.
 */
export function handleChatTemplateKeyDown(event: KeyboardEvent): boolean {
  const target = event.target
  if (!(target instanceof HTMLElement)) return false

  const inputElement =
    findChatInput(target) ?? target.closest<HTMLElement>(CHAT_INPUT_SELECTOR)
  if (!inputElement) return false

  const text = getChatInputText(inputElement)
  if (!hasTemplateVariables(text)) return false

  // 1. Enter key: submit prompt and clean brackets
  if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
    cleanTemplateBracketsInInput(inputElement)
    // Do not prevent default: allow Gemini native message submission!
    return false
  }

  // 2. Typing inside unmodified template variable: erase placeholder name immediately!
  const isPrintable =
    event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
  const isBackspaceOrDelete =
    event.key === "Backspace" || event.key === "Delete"

  if (isPrintable || isBackspaceOrDelete) {
    if (
      handleTemplateVariableTyping(
        inputElement,
        event,
        isPrintable,
        isBackspaceOrDelete
      )
    ) {
      return true
    }
  }

  // 3. Navigation keys (ArrowLeft, ArrowRight, Tab)
  if (
    event.key !== "ArrowRight" &&
    event.key !== "ArrowLeft" &&
    event.key !== "Tab"
  ) {
    return false
  }

  const vars = TemplateHighlighter.findVariablesInText(text)
  if (vars.length === 0) return false

  const selection = getInputSelectionOffsets(inputElement)
  if (!selection) return false

  const isBackwards =
    event.key === "ArrowLeft" || (event.key === "Tab" && event.shiftKey)

  let shouldJump = false

  if (event.key === "Tab") {
    shouldJump = true
  } else if (event.altKey || event.ctrlKey || event.metaKey) {
    shouldJump = true
  } else {
    // Arrow keys without modifiers
    const currentVar = vars.find(
      (v) =>
        (selection.start >= v.fullStart && selection.start <= v.fullEnd) ||
        (selection.end >= v.fullStart && selection.end <= v.fullEnd) ||
        (selection.start <= v.fullStart && selection.end >= v.fullEnd)
    )

    if (currentVar) {
      const isUnmodified = !isVariableModified(inputElement, currentVar)
      if (isUnmodified) {
        shouldJump = true
      } else {
        if (!isBackwards && selection.end >= currentVar.innerEnd) {
          shouldJump = true
        } else if (isBackwards && selection.start <= currentVar.innerStart) {
          shouldJump = true
        }
      }
    }
  }

  if (shouldJump) {
    event.preventDefault()
    event.stopPropagation()
    jumpToNextTemplateVariable(inputElement, isBackwards)
    return true
  }

  return false
}

export const handleGeminiSendTrigger = handleChatSendTrigger
export const handleGeminiTemplatePaste = handleChatTemplatePaste
export const handleGeminiTemplateKeyDown = handleChatTemplateKeyDown
