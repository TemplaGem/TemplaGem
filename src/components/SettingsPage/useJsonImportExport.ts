import { useRef, useState, type ChangeEvent } from "react"

import {
  downloadPromptsFile,
  importPromptsFromJson
} from "~src/services/import-export.service"
import { getStoredPrompts } from "~src/services/sync-storage"

export interface UseJsonImportExportOptions {
  isBusy?: boolean
  onPromptsChanged?: () => void
}

export interface UseJsonImportExportReturn {
  isExporting: boolean
  isImporting: boolean
  dataSuccess: string | null
  dataError: string | null
  fileInputRef: React.RefObject<HTMLInputElement | null>
  handleExport: () => Promise<void>
  handleImportClick: () => void
  handleFileChange: (e: ChangeEvent<HTMLInputElement>) => Promise<void>
  clearNotifications: () => void
}

/**
 * Custom hook encapsulating JSON import and export operations, file picker handling,
 * loading states, and user feedback notifications for SettingsPage.
 */
export function useJsonImportExport({
  isBusy = false,
  onPromptsChanged
}: UseJsonImportExportOptions = {}): UseJsonImportExportReturn {
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [dataSuccess, setDataSuccess] = useState<string | null>(null)
  const [dataError, setDataError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const clearNotifications = () => {
    setDataError(null)
    setDataSuccess(null)
  }

  const handleExport = async () => {
    if (isBusy) return
    clearNotifications()
    setIsExporting(true)
    try {
      const prompts = await getStoredPrompts()
      if (!prompts || prompts.length === 0) {
        setDataError("No prompts available to export.")
        return
      }
      downloadPromptsFile(prompts)
      setDataSuccess(`Successfully exported ${prompts.length} prompt(s).`)
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : "Failed to export prompts"
      )
    } finally {
      setIsExporting(false)
    }
  }

  const handleImportClick = () => {
    if (isBusy) return
    clearNotifications()
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    clearNotifications()
    setIsImporting(true)
    try {
      const text = await file.text()
      const result = await importPromptsFromJson(text)
      if (result.skippedCount > 0) {
        setDataSuccess(
          `Successfully imported ${result.importedCount} prompt(s) (${result.skippedCount} skipped due to invalid format).`
        )
      } else {
        setDataSuccess(
          `Successfully imported ${result.importedCount} prompt(s).`
        )
      }
      onPromptsChanged?.()
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : "Failed to import prompts"
      )
    } finally {
      setIsImporting(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  return {
    isExporting,
    isImporting,
    dataSuccess,
    dataError,
    fileInputRef,
    handleExport,
    handleImportClick,
    handleFileChange,
    clearNotifications
  }
}
