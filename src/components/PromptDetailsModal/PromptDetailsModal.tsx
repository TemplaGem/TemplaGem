import React from "react"
import {
  MdCheck,
  MdClose,
  MdContentCopy,
  MdDeleteOutline,
  MdEdit
} from "react-icons/md"

import IconPicker from "~src/components/IconPicker/IconPicker"
import TemplateHighlight from "~src/components/TemplateHighlight/TemplateHighlight"
import Btn from "~src/components/ui/Btn/Btn"
import type { IPrompt } from "~src/types"
import { resolvePromptIcon } from "~src/utils/prompt-icons"
import { hasTemplateVariables } from "~src/utils/template"

import PromptDeleteConfirm from "./PromptDeleteConfirm"
import css from "./PromptDetailsModal.module.scss"
import { usePromptDetails } from "./usePromptDetails"

interface PromptDetailsModalProps {
  prompt: IPrompt | null
  isOpen: boolean
  onClose: () => void
  onUpdated?: (updatedPrompt: IPrompt) => void
  onDeleted?: (promptId: string) => void
}

export default function PromptDetailsModal({
  prompt,
  isOpen,
  onClose,
  onUpdated,
  onDeleted
}: PromptDetailsModalProps) {
  const {
    currentPrompt,
    title,
    setTitle,
    body,
    setBody,
    customTagsInput,
    setCustomTagsInput,
    isEditing,
    setIsEditing,
    isConfirmingDelete,
    setIsConfirmingDelete,
    isSaving,
    isDeleting,
    isBusy,
    error,
    copied,
    handleCopyPrompt,
    handleSaveChanges,
    handleDeletePrompt,
    handleCancelEdit,
    handleIconChange
  } = usePromptDetails({
    prompt,
    onUpdated,
    onDeleted,
    onClose
  })

  if (!isOpen || !currentPrompt) {
    return null
  }

  return (
    <div
      className={css.overlay}
      onClick={onClose}>
      <div
        className={css.modal}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="prompt-details-title">
        {/* Header + Title Section */}
        <div className={css.modalHeader}>
          <div className={css.headerMain}>
            <IconPicker
              compact
              value={currentPrompt.icon ?? resolvePromptIcon(currentPrompt)}
              onChange={handleIconChange}
              disabled={isBusy}
            />
            <div className={css.titleDisplayRow}>
              <h2
                id="prompt-details-title"
                className={css.modalTitle}>
                {currentPrompt.title}
              </h2>
            </div>
          </div>
          <div className={css.headerRightActions}>
            {!isEditing && (
              <button
                type="button"
                className={`${css.iconActionBtn} ${css.editBtn}`}
                onClick={() => setIsEditing(true)}
                disabled={isBusy}>
                <MdEdit size={14} />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              className={css.closeBtn}
              onClick={onClose}
              aria-label="Close modal">
              <MdClose size={16} />
            </button>
          </div>
        </div>

        {/* Title Editor (when in Edit mode) */}
        {isEditing && (
          <div className={css.section}>
            <label
              htmlFor="edit-prompt-title"
              className={css.label}>
              Title
            </label>
            <input
              id="edit-prompt-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Prompt title"
              className={css.input}
              maxLength={100}
              autoFocus
            />
          </div>
        )}

        {/* Tags Section */}
        <div className={css.section}>
          <div className={css.sectionHeader}>
            <label
              htmlFor={isEditing ? "edit-prompt-tags" : undefined}
              className={css.label}>
              Tags
            </label>
          </div>

          {isEditing ? (
            <input
              id="edit-prompt-tags"
              type="text"
              value={customTagsInput}
              onChange={(e) => setCustomTagsInput(e.target.value)}
              placeholder="Tags (comma separated)"
              className={css.input}
            />
          ) : (
            <div className={css.tagsList}>
              {currentPrompt.tags && currentPrompt.tags.length > 0 ? (
                currentPrompt.tags.map((tag) => (
                  <span
                    key={tag}
                    className={css.tagBadge}>
                    {tag}
                  </span>
                ))
              ) : (
                <span className={css.emptyTags}>No tags</span>
              )}
            </div>
          )}
        </div>

        {/* Prompt Body Section */}
        <div className={css.section}>
          <div className={css.sectionHeader}>
            <label
              htmlFor={isEditing ? "edit-prompt-body" : undefined}
              className={css.label}>
              Prompt Text
            </label>
            {!isEditing && (
              <div className={css.inlineActions}>
                <button
                  type="button"
                  className={`${css.iconActionBtn} ${css.copyActionBtn}`}
                  onClick={() => void handleCopyPrompt()}>
                  {copied ? <MdCheck size={14} /> : <MdContentCopy size={13} />}
                  <span>{copied ? "Copied!" : "Copy"}</span>
                </button>
              </div>
            )}
          </div>

          {isEditing ? (
            <>
              <textarea
                id="edit-prompt-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your prompt template here..."
                className={css.textarea}
                maxLength={10000}
              />
              {hasTemplateVariables(body) && (
                <div
                  className={css.templatePreviewBox}
                  data-testid="template-preview-box">
                  <span className={css.templatePreviewLabel}>
                    Template preview:
                  </span>
                  <TemplateHighlight text={body} />
                </div>
              )}
            </>
          ) : (
            <div className={css.bodyBox}>
              <TemplateHighlight text={currentPrompt.body} />
            </div>
          )}
        </div>

        {(currentPrompt.createdAt || currentPrompt.updatedAt) && (
          <div className={css.metaInfo}>
            {currentPrompt.createdAt && (
              <span>
                Created:{" "}
                {new Date(currentPrompt.createdAt).toLocaleDateString()}
              </span>
            )}
            {currentPrompt.updatedAt && (
              <span>
                Updated:{" "}
                {new Date(currentPrompt.updatedAt).toLocaleDateString()}
              </span>
            )}
          </div>
        )}

        {error && <div className={css.errorBox}>{error}</div>}

        {isConfirmingDelete ? (
          <PromptDeleteConfirm
            isDeleting={isDeleting}
            isBusy={isBusy}
            onCancel={() => setIsConfirmingDelete(false)}
            onConfirm={() => void handleDeletePrompt()}
          />
        ) : isEditing ? (
          <div className={css.footerActions}>
            <Btn
              type="button"
              styleType="secondary"
              onClick={handleCancelEdit}
              disabled={isBusy}
              className={css.actionBtn}>
              <MdClose size={15} />
              <span>Cancel</span>
            </Btn>
            <Btn
              type="button"
              styleType="primary"
              onClick={() => void handleSaveChanges()}
              disabled={isBusy}
              className={css.actionBtn}>
              <MdCheck size={16} />
              <span>{isSaving ? "Saving..." : "Save changes"}</span>
            </Btn>
          </div>
        ) : (
          <div className={css.footerActions}>
            <button
              type="button"
              className={css.deleteBtn}
              onClick={() => setIsConfirmingDelete(true)}
              disabled={isBusy}>
              <MdDeleteOutline size={16} />
              <span>Delete</span>
            </button>
            <Btn
              type="button"
              styleType="secondary"
              onClick={onClose}
              disabled={isBusy}
              className={css.actionBtn}>
              <MdClose size={15} />
              <span>Close</span>
            </Btn>
          </div>
        )}
      </div>
    </div>
  )
}
