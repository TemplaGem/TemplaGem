import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useJsonImportExport } from "../components/SettingsPage/useJsonImportExport"
import * as importExportService from "../services/import-export.service"
import * as syncStorage from "../services/sync-storage"
import type { IPrompt } from "../types"

describe("useJsonImportExport hook", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("handles export successfully when prompts are available", async () => {
    const mockPrompts: IPrompt[] = [
      { _id: "1", title: "Test", body: "Body", tags: [] }
    ]
    vi.spyOn(syncStorage, "getStoredPrompts").mockResolvedValue(mockPrompts)
    const downloadSpy = vi
      .spyOn(importExportService, "downloadPromptsFile")
      .mockImplementation(() => {})

    const { result } = renderHook(() => useJsonImportExport())

    await act(async () => {
      await result.current.handleExport()
    })

    expect(downloadSpy).toHaveBeenCalledWith(mockPrompts)
    expect(result.current.dataSuccess).toBe(
      "Successfully exported 1 prompt(s)."
    )
    expect(result.current.dataError).toBeNull()
  })

  it("sets error message when exporting empty prompts list", async () => {
    vi.spyOn(syncStorage, "getStoredPrompts").mockResolvedValue([])

    const { result } = renderHook(() => useJsonImportExport())

    await act(async () => {
      await result.current.handleExport()
    })

    expect(result.current.dataError).toBe("No prompts available to export.")
    expect(result.current.dataSuccess).toBeNull()
  })

  it("does not trigger export when isBusy is true", async () => {
    const getPromptsSpy = vi.spyOn(syncStorage, "getStoredPrompts")

    const { result } = renderHook(() => useJsonImportExport({ isBusy: true }))

    await act(async () => {
      await result.current.handleExport()
    })

    expect(getPromptsSpy).not.toHaveBeenCalled()
  })

  it("clicks file input when handleImportClick is called", () => {
    const { result } = renderHook(() => useJsonImportExport())

    const mockInput = document.createElement("input")
    const clickSpy = vi.spyOn(mockInput, "click")
    result.current.fileInputRef.current = mockInput

    act(() => {
      result.current.handleImportClick()
    })

    expect(clickSpy).toHaveBeenCalled()
  })

  it("clears notifications via clearNotifications", () => {
    const { result } = renderHook(() => useJsonImportExport())

    act(() => {
      result.current.clearNotifications()
    })

    expect(result.current.dataError).toBeNull()
    expect(result.current.dataSuccess).toBeNull()
  })
})
