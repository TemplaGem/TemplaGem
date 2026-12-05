import { useCallback, useEffect, useRef, useState } from "react"

import { findChatInput, findChatInputContainer } from "../helpers/chat-elements"
import {
  computeChatPopoverPosition,
  type ChatPopoverPosition
} from "../helpers/chat-position"

export function useChatPopoverPosition(
  isOpen: boolean,
  popoverRef: React.RefObject<HTMLElement | null>
) {
  const [position, setPosition] = useState<ChatPopoverPosition>({
    top: 24,
    left: 24,
    width: 360,
    dockedAbove: true
  })
  const activeInputRef = useRef<HTMLElement | null>(null)

  const updatePositionForTarget = useCallback(
    (target: EventTarget | null): boolean => {
      const matchedInput = findChatInput(target, popoverRef.current)
      if (!matchedInput) {
        return false
      }
      activeInputRef.current = matchedInput
      const container = findChatInputContainer(matchedInput)
      const containerRect = container ? container.getBoundingClientRect() : null
      setPosition(
        computeChatPopoverPosition(
          matchedInput.getBoundingClientRect(),
          containerRect
        )
      )
      return true
    },
    [popoverRef]
  )

  useEffect(() => {
    if (!isOpen) return

    const updatePosition = () => {
      if (!activeInputRef.current) return
      const container = findChatInputContainer(activeInputRef.current)
      const containerRect = container ? container.getBoundingClientRect() : null
      setPosition(
        computeChatPopoverPosition(
          activeInputRef.current.getBoundingClientRect(),
          containerRect
        )
      )
    }

    window.addEventListener("resize", updatePosition)
    window.addEventListener("scroll", updatePosition, true)
    return () => {
      window.removeEventListener("resize", updatePosition)
      window.removeEventListener("scroll", updatePosition, true)
    }
  }, [isOpen])

  return {
    position,
    setPosition,
    activeInputRef,
    updatePositionForTarget
  }
}

export const useGeminiPopoverPosition = useChatPopoverPosition
