import {
  TemplateHighlighter,
  type TemplateVariableLocation
} from "./TemplateHighlighter"

export * from "./chat-elements"
export * from "./chat-position"
export * from "./chat-selection"
export * from "./chat-template-state"
export * from "./chat-input-sync"
export * from "./chat-event-handlers"
export * from "./TemplateHighlighter"

// Explicit named re-exports for bundlers (like Parcel / Plasmo) that struggle with barrel re-exports:
export {
  computeChatPopoverPosition,
  computeGeminiPopoverPosition,
  POPOVER_OFFSET_PX,
  POPOVER_ESTIMATED_HEIGHT_PX,
  POPOVER_WIDTH_PX,
  VIEWPORT_MARGIN_PX,
  type ChatPopoverPosition,
  type GeminiPopoverPosition
} from "./chat-position"

export {
  handleChatSendTrigger,
  handleGeminiSendTrigger,
  handleTemplateVariableTyping,
  handleChatTemplatePaste,
  handleGeminiTemplatePaste,
  handleChatTemplateKeyDown,
  handleGeminiTemplateKeyDown
} from "./chat-event-handlers"

export {
  findChatInput,
  findGeminiInput,
  findChatInputContainer,
  findGeminiInputContainer,
  findAllChatInputs,
  findAllGeminiInputs,
  isChatInputElement,
  isGeminiInputElement,
  isChatInputContainer,
  isGeminiInputContainer,
  isChatSendButton,
  isGeminiSendButton,
  findChatSendButton,
  findGeminiSendButton,
  detectChatPageTheme,
  detectGeminiPageTheme,
  detectPageTheme,
  getOrCreateChatRootContainer,
  getOrCreateGeminiRootContainer,
  isChatRootContainer,
  isGeminiRootContainer,
  CHAT_INPUT_SELECTOR,
  GEMINI_INPUT_SELECTOR,
  CHAT_INPUT_SELECTORS,
  GEMINI_INPUT_SELECTORS,
  CHAT_CONTAINER_SELECTOR,
  GEMINI_CONTAINER_SELECTOR,
  CHAT_CONTAINER_SELECTORS,
  GEMINI_CONTAINER_SELECTORS,
  TEMPLAGEM_ROOT_CONTAINER_ID,
  TEMPLAGEM_ROOT_ID,
  TEMPLAGEM_GEMINI_ROOT_ID
} from "./chat-elements"

export {
  dispatchInputEvent,
  cleanTemplateBracketsInInput,
  insertTextIntoChatInput,
  insertTextIntoGeminiInput
} from "./chat-input-sync"

export {
  getChatInputText,
  getGeminiInputText,
  getInputSelectionOffsets,
  setCollapsedInputCursor
} from "./chat-selection"

export {
  jumpToNextTemplateVariable,
  highlightActiveVariableElement,
  resetModifiedTemplateVariables,
  isVariableModified,
  modifiedVariableIndices
} from "./chat-template-state"

export const TEMPLAGEM_TEMPLATE_STYLE_ID = "templagem-template-variable-styles"

/**
 * Applies template variable highlight classes instead of injecting dynamic <style> tags.
 */
export function injectTemplateVariableStyles(
  element?: HTMLElement | HTMLTextAreaElement | null
): void {
  TemplateHighlighter.applyHighlightClasses(element)
}

/**
 * Finds all {{variable}} positions in a given text string.
 */
export function findTemplateVariablesInText(
  text: string
): TemplateVariableLocation[] {
  return TemplateHighlighter.findVariablesInText(text)
}

/**
 * Builds HTML string where all {{variable}} expressions are wrapped in styled spans.
 */
export function buildTemplateHtml(text: string): string {
  return TemplateHighlighter.buildTemplateHtml(text)
}
