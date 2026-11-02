import React, { useState } from "react"
import { MdCheck, MdContentCopy } from "react-icons/md"

import PromptIcon from "../PromptIcon/PromptIcon"
import css from "./PromptCard.module.scss"

interface PromptCardProps {
  name: string
  description: string
  type: string
  tags?: string[]
  icon?: string
  onClick?: () => void
}

export default function PromptCard({
  name,
  type,
  description,
  tags,
  icon,
  onClick
}: PromptCardProps) {
  const [copied, setCopied] = useState(false)

  const handleCopyClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    void navigator.clipboard?.writeText(description)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLLIElement>) => {
    if (e.target !== e.currentTarget) return
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      onClick?.()
    }
  }

  return (
    <li
      className={css.promptCard}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}>
      <PromptIcon
        icon={icon}
        type={type}
        tags={tags}
      />
      <div className={css.promptCardContent}>
        <div className={css.promptCardTitleWrapper}>
          <h3 className={css.promptCardTitle}>{name}</h3>
          <button
            type={"button"}
            className={`${css.copyBtn} ${copied ? css.copyBtnCopied : ""}`}
            onClick={handleCopyClick}
            title={copied ? "Copied!" : "Copy prompt"}
            aria-label={copied ? "Copied!" : "Copy prompt"}>
            {copied ? (
              <MdCheck size={15} />
            ) : (
              <MdContentCopy
                size={14}
                className={css.copyBtnIcon}
                aria-hidden={true}
              />
            )}
          </button>
        </div>
        <p className={css.promptCardDescription}>{description}</p>
        {tags && tags.length > 0 && (
          <div className={css.tagsRow}>
            {tags.map((tag) => (
              <span
                key={tag}
                className={css.tagBadge}>
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </li>
  )
}
