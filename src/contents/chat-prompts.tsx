import { QueryClientProvider } from "@tanstack/react-query"
import type { PlasmoCSConfig } from "plasmo"
import React, { useRef, useState } from "react"

import TagFilter from "../components/TagFilter/TagFilter"
import type { IPrompt } from "../types"
import { loadPromptsForContentScript } from "./helpers/chat-api"
import {
  cleanTemplateBracketsInInput,
  computeChatPopoverPosition,
  computeGeminiPopoverPosition,
  handleChatSendTrigger,
  handleChatTemplateKeyDown,
  handleChatTemplatePaste,
  handleGeminiSendTrigger,
  handleGeminiTemplateKeyDown,
  handleGeminiTemplatePaste,
  handleTemplateVariableTyping,
  insertTextIntoChatInput,
  insertTextIntoGeminiInput,
  jumpToNextTemplateVariable,
  type ChatPopoverPosition,
  type GeminiPopoverPosition
} from "./helpers/chat-dom"
import {
  CHAT_INPUT_SELECTOR,
  detectChatPageTheme,
  detectGeminiPageTheme,
  findChatInput,
  findChatInputContainer,
  findGeminiInput,
  findGeminiInputContainer,
  GEMINI_INPUT_SELECTOR,
  getOrCreateChatRootContainer,
  getOrCreateGeminiRootContainer
} from "./helpers/chat-elements"
import css from "./chat-prompts.module.scss"
import { createDefaultQueryClient } from "./helpers/chat-query-client"
import { ChatHeader, GeminiHeader } from "./components/ChatHeader"
import { ChatPromptList, GeminiPromptList } from "./components/ChatPromptList"
import { ChatStateView, GeminiStateView } from "./components/ChatStateView"
import { AdapterFactory } from "./core/adapters/AdapterFactory"
import { DiscoveryEngine } from "./core/discovery-engine"
import {
  useChatOverlayEvents,
  useGeminiOverlayEvents
} from "./hooks/useChatOverlayEvents"
import {
  useChatPopoverPosition,
  useGeminiPopoverPosition
} from "./hooks/useChatPopoverPosition"
import {
  useChatPromptFilters,
  useGeminiPromptFilters
} from "./hooks/useChatPromptFilters"
import {
  useChatPromptsQuery,
  useGeminiPromptsQuery
} from "./hooks/useChatPromptsQuery"
import { usePlatformTheme } from "./hooks/usePlatformTheme"
import { useThemeStorage } from "./hooks/useThemeStorage"
import { TemplateHighlighter } from "./helpers/TemplateHighlighter"

import "./template-variables.scss"

export const config: PlasmoCSConfig = {
  matches: [
    "https://gemini.google.com/*",
    "https://chatgpt.com/*",
    "https://chat.openai.com/*",
    "https://claude.ai/*",
    "https://chat.deepseek.com/*"
  ]
}

// Re-export DOM helpers, query client, & API for backwards-compatibility with tests
export const getRootContainer = getOrCreateChatRootContainer
export const findGeminiInputTarget = findChatInput
export const computePopoverPosition = computeChatPopoverPosition
export const insertPromptIntoElement = insertTextIntoChatInput
export const detectPageTheme = detectChatPageTheme
export {
  cleanTemplateBracketsInInput,
  createDefaultQueryClient,
  findChatInputContainer,
  findGeminiInputContainer,
  handleChatSendTrigger,
  handleGeminiSendTrigger,
  handleChatTemplateKeyDown,
  handleGeminiTemplateKeyDown,
  handleChatTemplatePaste,
  handleGeminiTemplatePaste,
  handleTemplateVariableTyping,
  jumpToNextTemplateVariable,
  loadPromptsForContentScript,
  useThemeStorage,
  useChatPromptsQuery,
  useGeminiPromptsQuery,
  useChatPromptFilters,
  useGeminiPromptFilters,
  useChatPopoverPosition,
  useGeminiPopoverPosition,
  useChatOverlayEvents,
  useGeminiOverlayEvents,
  usePlatformTheme,
  TemplateHighlighter,
  type ChatPopoverPosition,
  type GeminiPopoverPosition
}

export const ChatPromptsOverlayContent: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)

  // TanStack Query handles fetching, caching, loading, error, and refresh states
  const {
    prompts,
    isLoading,
    isAuthenticated,
    errorMessage,
    theme: apiTheme,
    refreshPrompts
  } = useChatPromptsQuery({ enabled: isOpen })

  // Dedicated custom hook for storage-backed theme changes
  const [theme] = useThemeStorage(apiTheme)
  const isDark = theme === "dark"

  // Dedicated custom hook for platform-specific dynamic accent colors from manifest
  const { cssVariables: platformCssVariables } = usePlatformTheme(isDark)

  // Dedicated custom hook for popover coordinates and resize/scroll listeners
  const { position, activeInputRef, updatePositionForTarget } =
    useChatPopoverPosition(isOpen, popoverRef)

  // Dedicated custom hook for search query, tag filtering, and index tracking
  const {
    searchQuery,
    setSearchQuery,
    selectedTag,
    setSelectedTag,
    selectedIndex,
    setSelectedIndex,
    selectedIndexRef,
    availableTags,
    filteredPrompts,
    filteredPromptsRef
  } = useChatPromptFilters(prompts, isOpen)

  const handleSelectPrompt = (prompt: IPrompt) => {
    const input =
      activeInputRef.current ??
      findChatInput(document.activeElement) ??
      DiscoveryEngine.findInput(null, null) ??
      document.querySelector<HTMLElement>(CHAT_INPUT_SELECTOR)
    if (input) {
      activeInputRef.current = input
      const adapter = AdapterFactory.createAdapter(undefined, null, input)
      adapter.insertText(prompt.body, input)
    }
    setIsOpen(false)
  }

  // Dedicated custom hook for global DOM events (Esc, typing dismissal, arrows, click outside, submit)
  useChatOverlayEvents({
    isOpen,
    setIsOpen,
    popoverRef,
    activeInputRef,
    filteredPromptsRef,
    selectedIndexRef,
    setSelectedIndex,
    handleSelectPrompt,
    updatePositionForTarget
  })

  if (!isOpen) {
    return null
  }

  const isDockedAbove = position.dockedAbove && position.bottom !== undefined
  const hasStateContent =
    isLoading ||
    !isAuthenticated ||
    Boolean(errorMessage) ||
    filteredPrompts.length === 0

  return (
    <div
      ref={popoverRef}
      className={`${css.popover} ${
        position.dockedAbove ? css.dockedAbove : css.dockedBelow
      }`}
      data-theme={theme}
      style={
        {
          left: `${position.left}px`,
          width: `${position.width}px`,
          ...(isDockedAbove
            ? { bottom: `${position.bottom}px`, top: "auto" }
            : { top: `${position.top}px`, bottom: "auto" }),
          ...(position.maxHeight
            ? { maxHeight: `${position.maxHeight}px` }
            : {}),
          ...platformCssVariables
        } as React.CSSProperties
      }
      role="dialog"
      aria-label="TemplaGem Gemini Prompts">
      <ChatHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onRefresh={() => void refreshPrompts()}
        onClose={() => setIsOpen(false)}
        isLoading={isLoading}
      />

      {availableTags.length > 0 && (
        <div className={css.geminiTagFilterWrapper}>
          <TagFilter
            tags={availableTags}
            selectedTag={selectedTag}
            onSelectTag={setSelectedTag}
          />
        </div>
      )}

      {hasStateContent ? (
        <ChatStateView
          isLoading={isLoading}
          isAuthenticated={isAuthenticated}
          errorMessage={errorMessage}
          totalPromptsCount={prompts.length}
          onResetFilters={() => {
            setSearchQuery("")
            setSelectedTag(null)
          }}
          onRetry={() => void refreshPrompts()}
        />
      ) : (
        <ChatPromptList
          prompts={filteredPrompts}
          selectedIndex={selectedIndex}
          onSelectPrompt={handleSelectPrompt}
          onHoverIndex={setSelectedIndex}
          listRef={listRef}
        />
      )}
    </div>
  )
}

export const GeminiPromptsOverlayContent = ChatPromptsOverlayContent

export const ChatPromptsOverlay: React.FC = () => {
  const [queryClient] = useState(() => createDefaultQueryClient())

  return (
    <QueryClientProvider client={queryClient}>
      <ChatPromptsOverlayContent />
    </QueryClientProvider>
  )
}

export const GeminiPromptsOverlay = ChatPromptsOverlay

export default ChatPromptsOverlay
