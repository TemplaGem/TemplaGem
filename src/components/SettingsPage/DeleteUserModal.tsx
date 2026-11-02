import React, { useState } from "react"
import { MdClose, MdPersonRemove } from "react-icons/md"
import * as z from "zod"

import Btn from "~src/components/ui/Btn/Btn"
import { invalidatePromptsCache } from "~src/prompts-api"
import { clearPromptsDB } from "~src/services/indexed-db"
import { clearSyncQueue } from "~src/services/sync-storage"
import { deleteUser } from "~src/user-api"

import css from "./SettingsPage.module.scss"

interface DeleteUserModalProps {
  isOpen: boolean
  onClose: () => void
  onAccountDeleted: () => void
  onBusyChange?: (isBusy: boolean) => void
}

export default function DeleteUserModal({
  isOpen,
  onClose,
  onAccountDeleted,
  onBusyChange
}: DeleteUserModalProps) {
  const [password, setPassword] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleClose = () => {
    if (isDeleting) return
    setPassword("")
    setError(null)
    onClose()
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (isDeleting) return
    setError(null)
    setIsDeleting(true)
    onBusyChange?.(true)
    try {
      await deleteUser({ password })
      await clearPromptsDB().catch(() => null)
      await clearSyncQueue().catch(() => null)
      invalidatePromptsCache()
      onClose()
      onAccountDeleted()
    } catch (err) {
      if (err instanceof z.ZodError) {
        setError(err.issues[0]?.message || "Invalid password")
      } else {
        setError(
          err instanceof Error ? err.message : "Failed to delete account"
        )
      }
    } finally {
      setIsDeleting(false)
      onBusyChange?.(false)
    }
  }

  return (
    <div
      className={css.modalOverlay}
      onClick={handleClose}>
      <form
        className={css.confirmModal}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => void handleSubmit(e)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-user-modal-title"
        noValidate>
        <div className={css.confirmModalHeader}>
          <div className={css.confirmTitleGroup}>
            <div className={css.warningIconWrapper}>
              <MdPersonRemove size={20} />
            </div>
            <h3
              id="delete-user-modal-title"
              className={css.confirmModalTitle}>
              Delete account?
            </h3>
          </div>
          <button
            type="button"
            className={css.closeModalBtn}
            onClick={handleClose}
            disabled={isDeleting}
            aria-label="Close delete account modal">
            <MdClose size={16} />
          </button>
        </div>

        <p className={css.confirmModalText}>
          Enter your password to permanently delete your account and all
          associated prompts. This action cannot be undone.
        </p>

        <div className={css.fieldGroup}>
          <label
            htmlFor="delete-user-password"
            className={css.fieldLabel}>
            Password
          </label>
          <input
            id="delete-user-password"
            type="password"
            className={css.passwordInput}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            disabled={isDeleting}
            autoFocus
          />
        </div>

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
            type="submit"
            className={css.confirmDeleteBtn}
            disabled={isDeleting}>
            <MdPersonRemove size={17} />
            <span>{isDeleting ? "Deleting..." : "Confirm delete account"}</span>
          </button>
        </div>
      </form>
    </div>
  )
}

