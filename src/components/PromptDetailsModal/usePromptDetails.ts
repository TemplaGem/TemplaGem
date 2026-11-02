import { useEffect, useState } from "react"
import * as z from "zod"

import {
  deletePrompt,
  updatePromptBody,
  updatePromptIcon,
  updatePromptTags,
  updatePromptTitle
} from "~src/prompts-api"
import {
  enqueueDeletePrompt,
  enqueueUpdatePrompt,
  scheduleSync
} from "~src/services/sync.service"
import type { IPrompt } from "~src/types"
import { GUEST_MODE_STORAGE_KEY } from "~src/utils/auth"
import { setPromptIcon } from "~src/utils/prompt-icons"

export function getPromptId(prompt: IPrompt): string {
  const anyPrompt = prompt as unknown as Record<string, unknown>
  const rawId = anyPrompt._id ?? anyPrompt.id ?? anyPrompt.promptId
  if (rawId !== undefined && rawId !== null) {
    if (
      typeof rawId === "object" &&
      rawId !== null &&
      "$oid" in (rawId as Record<string, unknown>)
    ) {
      return String((rawId as { $oid: string }).$oid)
    }
    return String(rawId).trim()
  }
  return ""
}

function isNetworkError(err: unknown): boolean {
  if (err instanceof z.ZodError) return false
  const msg = err instanceof Error ? err.message : String(err)
  return (
    msg.includes("Network down") ||
    msg.includes("NetworkError") ||
    msg.includes("Failed to fetch") ||
    msg.toLowerCase().includes("offline") ||
    (typeof navigator !== "undefined" && !navigator.onLine)
  )
}

function isLocalOrGuestFallback(err: unknown, prompt: IPrompt | null): boolean {
  if (isNetworkError(err)) return true
  const isGuest =
    typeof window !== "undefined" &&
    window.localStorage.getItem(GUEST_MODE_STORAGE_KEY) === "true"
  if (isGuest || Boolean(prompt?.clientTempId)) {
    return !(err instanceof z.ZodError)
  }
  return false
}

function formatError(err: unknown, fallback: string): string {
  if (err instanceof z.ZodError) {
    return err.issues[0]?.message || "Validation error"
  }
  if (err instanceof Error) {
    return err.message
  }
  return fallback
}

interface UsePromptDetailsOptions {
  prompt: IPrompt | null
  onUpdated?: (updatedPrompt: IPrompt) => void
  onDeleted?: (promptId: string) => void
  onClose: () => void
}

export function usePromptDetails({
  prompt,
  onUpdated,
  onDeleted,
  onClose
}: UsePromptDetailsOptions) {
  const [currentPrompt, setCurrentPrompt] = useState<IPrompt | null>(prompt)
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [customTagsInput, setCustomTagsInput] = useState("")

  const [isEditing, setIsEditing] = useState(false)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)

  const [isSaving, setIsSaving] = useState(false)
  const [isSavingIcon, setIsSavingIcon] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setCurrentPrompt(prompt)
    if (prompt) {
      setTitle(prompt.title)
      setBody(prompt.body)
      setCustomTagsInput((prompt.tags ?? []).join(", "))
    }
    setIsEditing(false)
    setIsConfirmingDelete(false)
    setError(null)
    setCopied(false)
  }, [prompt])

  const promptId = currentPrompt ? getPromptId(currentPrompt) : ""
  const isBusy = isSaving || isSavingIcon || isDeleting

  const buildCombinedTags = (): string[] => {
    const customTags = customTagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
    return Array.from(new Set(customTags))
  }

  const handleCopyPrompt = async () => {
    if (!currentPrompt) return
    try {
      await navigator.clipboard.writeText(currentPrompt.body)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setError("Failed to copy prompt to clipboard")
    }
  }

  const handleSaveChanges = async () => {
    if (!currentPrompt || isBusy) return
    setError(null)
    setIsSaving(true)

    const trimmedTitle = title.trim()
    const trimmedBody = body.trim()
    const nextTags = buildCombinedTags()
    const prevTags = currentPrompt.tags ?? []

    const titleChanged = trimmedTitle !== currentPrompt.title
    const tagsChanged =
      nextTags.length !== prevTags.length ||
      nextTags.some((t, idx) => t !== prevTags[idx])
    const bodyChanged = trimmedBody !== currentPrompt.body

    let updated: IPrompt = { ...currentPrompt }

    try {
      try {
        if (titleChanged || (!tagsChanged && !bodyChanged)) {
          await updatePromptTitle({ promptId, title: trimmedTitle })
        }
        if (tagsChanged) {
          await updatePromptTags({ promptId, tags: nextTags })
        }
        if (bodyChanged) {
          await updatePromptBody({ promptId, body: trimmedBody })
        }
      } catch (networkErr) {
        if (!isLocalOrGuestFallback(networkErr, currentPrompt)) {
          throw networkErr
        }
      }

      await enqueueUpdatePrompt({
        promptId,
        clientTempId: currentPrompt.clientTempId,
        title: trimmedTitle,
        body: trimmedBody,
        tags: nextTags
      }).catch(() => null)
      scheduleSync(1500)

      updated = {
        ...updated,
        title: trimmedTitle,
        body: trimmedBody,
        tags: nextTags,
        updatedAt: new Date()
      }
      setTitle(trimmedTitle)
      setBody(trimmedBody)
      setCustomTagsInput(nextTags.join(", "))
      setCurrentPrompt(updated)
      setIsEditing(false)
      onUpdated?.(updated)
    } catch (err) {
      setError(formatError(err, "Failed to save changes"))
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeletePrompt = async () => {
    if (!currentPrompt || isBusy) return
    setError(null)
    setIsDeleting(true)
    try {
      try {
        await deletePrompt({ promptId })
      } catch (networkErr) {
        if (!isLocalOrGuestFallback(networkErr, currentPrompt)) {
          throw networkErr
        }
      }
      await enqueueDeletePrompt(promptId).catch(() => null)
      scheduleSync(1500)
      onDeleted?.(promptId)
      onClose()
    } catch (err) {
      setError(formatError(err, "Failed to delete prompt"))
    } finally {
      setIsDeleting(false)
    }
  }

  const handleCancelEdit = () => {
    if (!currentPrompt) return
    setTitle(currentPrompt.title)
    setBody(currentPrompt.body)
    setCustomTagsInput((currentPrompt.tags ?? []).join(", "))
    setIsEditing(false)
    setError(null)
  }

  const handleIconChange = async (newIcon: string) => {
    if (!currentPrompt || isBusy) return
    setError(null)
    setIsSavingIcon(true)
    const id = getPromptId(currentPrompt)
    try {
      if (!id) {
        throw new Error("Prompt ID is missing")
      }
      try {
        await updatePromptIcon({ promptId: id, icon: newIcon })
      } catch (networkErr) {
        if (!isLocalOrGuestFallback(networkErr, currentPrompt)) {
          throw networkErr
        }
      }
      await enqueueUpdatePrompt({
        promptId: id,
        clientTempId: currentPrompt.clientTempId,
        icon: newIcon
      }).catch(() => null)
      scheduleSync(1500)
      await setPromptIcon(id, newIcon)
      if (currentPrompt.title) {
        await setPromptIcon(currentPrompt.title, newIcon)
      }
      const updated = {
        ...currentPrompt,
        icon: newIcon,
        updatedAt: new Date()
      }
      setCurrentPrompt(updated)
      onUpdated?.(updated)
    } catch (err) {
      console.error("Failed to update icon:", err)
      setError(formatError(err, "Failed to update icon"))
    } finally {
      setIsSavingIcon(false)
    }
  }

  return {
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
    isSavingIcon,
    isDeleting,
    isBusy,
    error,
    copied,
    handleCopyPrompt,
    handleSaveChanges,
    handleDeletePrompt,
    handleCancelEdit,
    handleIconChange
  }
}
