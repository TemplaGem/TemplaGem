import React, { useState } from "react"
import { MdClose, MdDeleteForever, MdWarningAmber } from "react-icons/md"

import Btn from "~src/components/ui/Btn/Btn"
import { deleteAllPrompts, invalidatePromptsCache } from "~src/prompts-api"
import { clearPromptsDB } from "~src/services/indexed-db"
import { clearSyncQueue, saveStoredPrompts } from "~src/services/sync-storage"

import css from "./SettingsPage.module.scss"

interface DeleteAllPromptsModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (message: string) => void
  onBusyChange?: (isBusy: boolean) => void
}

export default function DeleteAllPromptsModal({
  isOpen,
  onClose,
  onSuccess,
  onBusyChange
}: DeleteAllPromptsModalProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleClose = () => {
    if (isDeleting) return
    setError(null)
    onClose()
  }

  const handleConfirm = async () => {
    if (isDeleting) return
    setError(null)
    setIsDeleting(true)
    onBusyChange?.(true)
    try {
      await deleteAllPrompts()
      await clearPromptsDB().catch(() => null)
      await clearSyncQueue().catch(() => null)
      await saveStoredPrompts([]).catch(() => null)
      invalidatePromptsCache()
      onSuccess("All prompts have been deleted.")
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete all prompts"
      )
    } finally {
      setIsDeleting(false)
      onBusyChange?.(false)
    }
  }

  return (
    <div
      className={css.modalOverlay}
      onClick={handleClose}>
      <div
        className={css.confirmModal}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-all-modal-title">
        <div className={css.confirmModalHeader}>
          <div className={css.confirmTitleGroup}>
            <div className={css.warningIconWrapper}>
              <MdWarningAmber size={20} />
            </div>
            <h3
              id="delete-all-modal-title"
              className={css.confirmModalTitle}>
              Delete all prompts?
            </h3>
          </div>
          <button
            type="button"
            className={css.closeModalBtn}
            onClick={handleClose}
            disabled={isDeleting}
            aria-label="Close confirmation modal">
            <MdClose size={16} />
          </button>
        </div>

        <p className={css.confirmModalText}>
          Are you sure you want to delete all your prompts? This action is
          permanent and cannot be undone.
        </p>

        {error && <div className={css.errorBox}>{error}</div>}

        <div className={css.confirmModalActions}>
          <Btn
            type="button"
            styleType="secondary"
            className={css.modalActionBtn}
            onClick={handleClose}
            disabled={isDeleting}>
            <MdClose size={15} />
            <span>Cancel</span>
          </Btn>
          <button
            type="button"
            className={css.confirmDeleteBtn}
            onClick={() => void handleConfirm()}
            disabled={isDeleting}>
            <MdDeleteForever size={17} />
            <span>{isDeleting ? "Deleting..." : "Confirm delete all"}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

