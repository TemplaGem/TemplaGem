import React from "react"

import PromptIcon from "../../components/PromptIcon/PromptIcon"
import TemplateHighlight from "../../components/TemplateHighlight/TemplateHighlight"
import type { IPrompt } from "../../types"
import { resolvePromptIcon } from "../../utils/prompt-icons"
import css from "../chat-prompts.module.scss"
import { EnterIcon } from "./ChatIcons"

export interface ChatPromptItemProps {
  prompt: IPrompt
  isSelected: boolean
  onSelect: (prompt: IPrompt) => void
  onMouseEnter: () => void
}

export type GeminiPromptItemProps = ChatPromptItemProps

export const ChatPromptItem: React.FC<ChatPromptItemProps> = ({
  prompt,
  isSelected,
  onSelect,
  onMouseEnter
}) => (
  <button
    type="button"
    className={`${css.promptItem} ${isSelected ? css.promptItemSelected : ""}`}
    onClick={() => onSelect(prompt)}
    onMouseEnter={onMouseEnter}>
    <div className={css.promptItemContent}>
      <div className={css.promptIconWrapper}>
        <PromptIcon
          icon={prompt.icon ?? resolvePromptIcon(prompt)}
          type={prompt.tags?.[0] ?? "other"}
          tags={prompt.tags}
        />
      </div>
      <div className={css.itemDetails}>
        <div className={css.promptHeader}>
          <span className={css.promptTitle}>{prompt.title}</span>
          {prompt.tags && prompt.tags.length > 0 && (
            <div
              className={css.tagRow}
              title={prompt.tags.map((tag) => `#${tag}`).join(" ")}>
              <span className={css.tagBadge}>#{prompt.tags[0]}</span>
              {prompt.tags.length > 1 && (
                <span className={css.tagBadgeMore}>
                  +{prompt.tags.length - 1}
                </span>
              )}
            </div>
          )}
        </div>
        <div className={css.promptPreview}>
          <TemplateHighlight text={prompt.body} />
        </div>
      </div>
    </div>
    <div className={css.insertHint}>
      <EnterIcon className={css.enterIcon} />
      <span>Insert</span>
    </div>
  </button>
)

export const GeminiPromptItem = ChatPromptItem
