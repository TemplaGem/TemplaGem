import React from "react"
import { MdClose, MdDeleteOutline } from "react-icons/md"

import Btn from "~src/components/ui/Btn/Btn"

import css from "./PromptDetailsModal.module.scss"

interface PromptDeleteConfirmProps {
  isDeleting: boolean
  isBusy: boolean
  onCancel: () => void
  onConfirm: () => void
}

export default function PromptDeleteConfirm({
  isDeleting,
  isBusy,
  onCancel,
  onConfirm
}: PromptDeleteConfirmProps) {
  return (
    <div className={css.deleteConfirmBox}>
      <span className={css.deleteConfirmText}>
        Are you sure you want to delete this prompt?
      </span>
      <div className={css.deleteConfirmActions}>
        <Btn
          type="button"
          styleType="secondary"
          onClick={onCancel}
          disabled={isBusy}
          className={css.actionBtn}>
          <MdClose size={15} />
          <span>Cancel</span>
        </Btn>
        <button
          type="button"
          className={css.deleteBtn}
          onClick={onConfirm}
          disabled={isBusy}>
          <MdDeleteOutline size={16} />
          <span>{isDeleting ? "Deleting..." : "Confirm Delete"}</span>
        </button>
      </div>
    </div>
  )
}

