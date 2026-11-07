import React, { useEffect } from "react"

import type { IPrompt } from "../../types"
import css from "../chat-prompts.module.scss"
import { ChatPromptItem, GeminiPromptItem } from "./ChatPromptItem"

export interface ChatPromptListProps {
  prompts: IPrompt[]
  selectedIndex: number
  onSelectPrompt: (prompt: IPrompt) => void
  onHoverIndex: (index: number) => void
  listRef?: React.RefObject<HTMLUListElement>
}

export type GeminiPromptListProps = ChatPromptListProps

export const ChatPromptList: React.FC<ChatPromptListProps> = ({
  prompts,
  selectedIndex,
  onSelectPrompt,
  onHoverIndex,
  listRef
}) => {
  useEffect(() => {
    if (!listRef?.current) return
    const buttons = listRef.current.querySelectorAll("button")
    const activeBtn = buttons[selectedIndex]
    activeBtn?.scrollIntoView?.({ block: "nearest" })
  }, [selectedIndex, listRef])

  return (
    <ul
      ref={listRef}
      className={css.list}>
      {prompts.map((prompt, index) => (
        <li key={prompt._id}>
          <ChatPromptItem
            prompt={prompt}
            isSelected={index === selectedIndex}
            onSelect={onSelectPrompt}
            onMouseEnter={() => onHoverIndex(index)}
          />
        </li>
      ))}
    </ul>
  )
}

export const GeminiPromptList = ChatPromptList
