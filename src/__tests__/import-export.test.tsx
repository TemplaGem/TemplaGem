import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import SettingsPage from "~src/components/SettingsPage/SettingsPage"
import {
  downloadPromptsFile,
  exportPromptsToJson,
  importPromptsBatch,
  importPromptsFromJson,
  parsePromptsFromJson
} from "~src/services/import-export.service"
import * as syncStorage from "~src/services/sync-storage"
import type { IPrompt } from "~src/types"

describe("Import and Export Service", () => {
  const samplePrompts: IPrompt[] = [
    {
      _id: "id-1",
      id: "id-1",
      title: "Code Review Assistant",
      body: "Review the following code for security and performance.",
      tags: ["code", "review"],
      icon: "code",
      access: "public",
      createdAt: "2026-01-01T12:00:00.000Z",
      updatedAt: "2026-01-02T12:00:00.000Z"
    },
    {
      _id: "id-2",
      id: "id-2",
      title: "Daily Planner",
      body: "Generate a daily plan based on priorities.",
      tags: ["productivity"],
      icon: "calendar",
      access: "private",
      createdAt: new Date("2026-01-03T12:00:00.000Z"),
      updatedAt: new Date("2026-01-04T12:00:00.000Z")
    }
  ]

  describe("exportPromptsToJson", () => {
    it("serializes prompts with version, appName, and metadata", () => {
      const jsonStr = exportPromptsToJson(samplePrompts)
      const parsed = JSON.parse(jsonStr)

      expect(parsed.appName).toBe("TemplaGem")
      expect(parsed.version).toBe(1)
      expect(parsed.totalPrompts).toBe(2)
      expect(parsed.exportedAt).toBeDefined()
      expect(parsed.prompts).toHaveLength(2)

      expect(parsed.prompts[0].title).toBe("Code Review Assistant")
      expect(parsed.prompts[0].body).toBe(
        "Review the following code for security and performance."
      )
      expect(parsed.prompts[0].tags).toEqual(["code", "review"])
      expect(parsed.prompts[0].icon).toBe("code")
      expect(parsed.prompts[0].access).toBe("public")
      expect(parsed.prompts[0].createdAt).toBe("2026-01-01T12:00:00.000Z")

      expect(parsed.prompts[1].title).toBe("Daily Planner")
      expect(parsed.prompts[1].createdAt).toBe("2026-01-03T12:00:00.000Z")
    })

    it("handles empty array of prompts", () => {
      const jsonStr = exportPromptsToJson([])
      const parsed = JSON.parse(jsonStr)
      expect(parsed.totalPrompts).toBe(0)
      expect(parsed.prompts).toEqual([])
    })

    it("handles prompts with missing optional fields", () => {
      const minimalPrompt: IPrompt[] = [
        {
          title: "Minimal Title",
          body: "Minimal Body",
          tags: []
        }
      ]
      const jsonStr = exportPromptsToJson(minimalPrompt)
      const parsed = JSON.parse(jsonStr)
      expect(parsed.prompts[0].icon).toBe("default")
      expect(parsed.prompts[0].access).toBe("private")
      expect(parsed.prompts[0].tags).toEqual([])
    })
  })

  describe("downloadPromptsFile", () => {
    beforeEach(() => {
      vi.restoreAllMocks()
    })

    it("creates an anchor tag and triggers download with URL.createObjectURL", () => {
      const createObjectURLMock = vi
        .fn()
        .mockReturnValue("blob:http://localhost/test-uuid")
      const revokeObjectURLMock = vi.fn()
      global.URL.createObjectURL = createObjectURLMock
      global.URL.revokeObjectURL = revokeObjectURLMock

      const clickSpy = vi.fn()
      const originalCreateElement = document.createElement.bind(document)
      vi.spyOn(document, "createElement").mockImplementation(
        (tagName: string) => {
          const el = originalCreateElement(tagName)
          if (tagName === "a") {
            el.click = clickSpy
          }
          return el
        }
      )

      downloadPromptsFile(samplePrompts, "custom-export.json")

      expect(createObjectURLMock).toHaveBeenCalled()
      expect(clickSpy).toHaveBeenCalled()
      expect(revokeObjectURLMock).toHaveBeenCalledWith(
        "blob:http://localhost/test-uuid"
      )
    })

    it("falls back to data URI when URL.createObjectURL throws or is unavailable", () => {
      const originalWindowURL = window.URL
      const originalGlobalURL = global.URL

      // Mock createObjectURL to throw or be undefined
      // @ts-expect-error mock fallback
      window.URL = {
        ...originalWindowURL,
        createObjectURL: undefined,
        revokeObjectURL: vi.fn()
      }
      // @ts-expect-error mock fallback
      global.URL = window.URL

      let createdHref = ""
      const originalCreateElement = document.createElement.bind(document)
      vi.spyOn(document, "createElement").mockImplementation(
        (tagName: string) => {
          const el = originalCreateElement(tagName)
          if (tagName === "a") {
            el.click = vi.fn(() => {
              createdHref = el.href
            })
          }
          return el
        }
      )

      downloadPromptsFile(samplePrompts)
      expect(createdHref).toContain("data:application/json;charset=utf-8")

      window.URL = originalWindowURL
      global.URL = originalGlobalURL
    })
  })

  describe("parsePromptsFromJson", () => {
    it("parses prompts from { prompts: [...] } object", () => {
      const jsonStr = JSON.stringify({
        prompts: [
          {
            title: "Prompt A",
            body: "Body A",
            tags: ["alpha", "beta"],
            icon: "star",
            access: "public"
          }
        ]
      })

      const res = parsePromptsFromJson(jsonStr)
      expect(res.valid).toHaveLength(1)
      expect(res.invalidCount).toBe(0)
      expect(res.totalFound).toBe(1)
      expect(res.valid[0].title).toBe("Prompt A")
      expect(res.valid[0].body).toBe("Body A")
      expect(res.valid[0].tags).toEqual(["alpha", "beta"])
      expect(res.valid[0].icon).toBe("star")
      expect(res.valid[0].access).toBe("public")
    })

    it("parses prompts from raw array [...]", () => {
      const jsonStr = JSON.stringify([
        {
          title: "Prompt Array",
          body: "Body Array",
          tags: ["tag1"]
        }
      ])

      const res = parsePromptsFromJson(jsonStr)
      expect(res.valid).toHaveLength(1)
      expect(res.valid[0].title).toBe("Prompt Array")
    })

    it("parses prompts from { data: [...] } and { items: [...] }", () => {
      const dataStr = JSON.stringify({
        data: [{ title: "Data Item", body: "Data Body" }]
      })
      expect(parsePromptsFromJson(dataStr).valid).toHaveLength(1)

      const itemsStr = JSON.stringify({
        items: [{ title: "Items Item", body: "Items Body" }]
      })
      expect(parsePromptsFromJson(itemsStr).valid).toHaveLength(1)
    })

    it("handles comma-separated string tags and defaults", () => {
      const jsonStr = JSON.stringify([
        {
          title: "String Tags",
          body: "Body",
          tags: "tagA, tagB , tagC"
        }
      ])
      const res = parsePromptsFromJson(jsonStr)
      expect(res.valid[0].tags).toEqual(["tagA", "tagB", "tagC"])
      expect(res.valid[0].icon).toBe("default")
      expect(res.valid[0].access).toBe("private")
    })

    it("skips invalid prompt items and tracks errors", () => {
      const jsonStr = JSON.stringify([
        null,
        { title: "", body: "Empty title" },
        { title: "No body", body: "" },
        { title: "Valid", body: "Valid body" }
      ])

      const res = parsePromptsFromJson(jsonStr)
      expect(res.valid).toHaveLength(1)
      expect(res.invalidCount).toBe(3)
      expect(res.errors).toHaveLength(3)
      expect(res.valid[0].title).toBe("Valid")
    })

    it("throws error when JSON string is empty or invalid format", () => {
      expect(() => parsePromptsFromJson("")).toThrow("The file is empty.")
      expect(() => parsePromptsFromJson("   ")).toThrow("The file is empty.")
      expect(() => parsePromptsFromJson("{ invalid json")).toThrow(
        "Invalid JSON file format."
      )
      expect(() =>
        parsePromptsFromJson(JSON.stringify({ notPrompts: 123 }))
      ).toThrow(
        "Invalid format: expected a JSON array or an object containing a 'prompts' array."
      )
    })
  })

  describe("importPromptsBatch & importPromptsFromJson", () => {
    it("returns empty array when importing empty batch", async () => {
      const res = await importPromptsBatch([])
      expect(res).toEqual([])
    })

    it("batches import into storage and enqueues sync items", async () => {
      const getStoredSpy = vi
        .spyOn(syncStorage, "getStoredPrompts")
        .mockResolvedValue([samplePrompts[0]])
      const saveStoredSpy = vi
        .spyOn(syncStorage, "saveStoredPrompts")
        .mockResolvedValue(undefined)
      const getQueueSpy = vi
        .spyOn(syncStorage, "getSyncQueue")
        .mockResolvedValue({
          created: [],
          updated: [],
          deletedIds: []
        })
      const saveQueueSpy = vi
        .spyOn(syncStorage, "saveSyncQueue")
        .mockResolvedValue(undefined)

      const jsonStr = JSON.stringify({
        prompts: [
          {
            title: "Imported Prompt 1",
            body: "Body 1",
            tags: ["new"]
          },
          {
            title: "Imported Prompt 2",
            body: "Body 2"
          }
        ]
      })

      const result = await importPromptsFromJson(jsonStr)

      expect(result.importedCount).toBe(2)
      expect(result.skippedCount).toBe(0)
      expect(result.totalFound).toBe(2)
      expect(saveStoredSpy).toHaveBeenCalled()
      expect(saveQueueSpy).toHaveBeenCalled()

      getStoredSpy.mockRestore()
      saveStoredSpy.mockRestore()
      getQueueSpy.mockRestore()
      saveQueueSpy.mockRestore()
    })

    it("throws error when no prompts are found or none are valid", async () => {
      await expect(
        importPromptsFromJson(JSON.stringify({ prompts: [] }))
      ).rejects.toThrow("No prompts found in the imported file.")

      await expect(
        importPromptsFromJson(JSON.stringify([{ title: "", body: "" }]))
      ).rejects.toThrow("No valid prompts found in the imported file.")
    })
  })
})

describe("SettingsPage - Data Management (Import & Export)", () => {
  const mockPrompts: IPrompt[] = [
    {
      _id: "p-1",
      title: "Test Export Prompt",
      body: "Test Export Body",
      tags: ["test"]
    }
  ]

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("renders Data & Backup section with Export and Import buttons", () => {
    render(<SettingsPage onBack={vi.fn()} />)

    expect(screen.getByText("Data & Backup")).toBeInTheDocument()
    expect(screen.getByText("Export Prompts")).toBeInTheDocument()
    expect(screen.getByText("Import Prompts")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /export prompts to json/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /import prompts from json/i })
    ).toBeInTheDocument()
  })

  it("exports prompts and shows success message when Export button is clicked", async () => {
    const user = userEvent.setup()
    vi.spyOn(syncStorage, "getStoredPrompts").mockResolvedValue(mockPrompts)

    const createObjectURLMock = vi.fn().mockReturnValue("blob:http://mock/123")
    global.URL.createObjectURL = createObjectURLMock
    global.URL.revokeObjectURL = vi.fn()

    render(<SettingsPage onBack={vi.fn()} />)

    const exportBtn = screen.getByRole("button", {
      name: /export prompts to json/i
    })
    await user.click(exportBtn)

    expect(
      await screen.findByText("Successfully exported 1 prompt(s).")
    ).toBeInTheDocument()
  })

  it("shows error message when Export is clicked with empty prompt store", async () => {
    const user = userEvent.setup()
    vi.spyOn(syncStorage, "getStoredPrompts").mockResolvedValue([])

    render(<SettingsPage onBack={vi.fn()} />)

    const exportBtn = screen.getByRole("button", {
      name: /export prompts to json/i
    })
    await user.click(exportBtn)

    expect(
      await screen.findByText("No prompts available to export.")
    ).toBeInTheDocument()
  })

  it("handles rejection when Export fails", async () => {
    const user = userEvent.setup()
    vi.spyOn(syncStorage, "getStoredPrompts").mockRejectedValue(
      new Error("Storage disk read error")
    )

    render(<SettingsPage onBack={vi.fn()} />)

    const exportBtn = screen.getByRole("button", {
      name: /export prompts to json/i
    })
    await user.click(exportBtn)

    expect(
      await screen.findByText("Storage disk read error")
    ).toBeInTheDocument()
  })

  it("imports prompts from selected JSON file and shows success notification", async () => {
    const user = userEvent.setup()
    const onPromptsChanged = vi.fn()
    vi.spyOn(syncStorage, "getStoredPrompts").mockResolvedValue([])
    vi.spyOn(syncStorage, "saveStoredPrompts").mockResolvedValue(undefined)
    vi.spyOn(syncStorage, "getSyncQueue").mockResolvedValue({
      created: [],
      updated: [],
      deletedIds: []
    })
    vi.spyOn(syncStorage, "saveSyncQueue").mockResolvedValue(undefined)

    render(
      <SettingsPage
        onBack={vi.fn()}
        onPromptsChanged={onPromptsChanged}
      />
    )

    const importBtn = screen.getByRole("button", {
      name: /import prompts from json/i
    })
    const fileInput = screen.getByTestId("import-json-file-input")

    const clickSpy = vi.spyOn(fileInput, "click")
    await user.click(importBtn)
    expect(clickSpy).toHaveBeenCalled()

    const validJson = JSON.stringify({
      prompts: [
        { title: "Imported 1", body: "Content 1", tags: ["a"] },
        { title: "Imported 2", body: "Content 2" }
      ]
    })
    const file = new File([validJson], "backup.json", {
      type: "application/json"
    })

    fireEvent.change(fileInput, { target: { files: [file] } })

    expect(
      await screen.findByText("Successfully imported 2 prompt(s).")
    ).toBeInTheDocument()
    expect(onPromptsChanged).toHaveBeenCalled()
  })

  it("reports skipped count when importing mixed valid and invalid prompts", async () => {
    vi.spyOn(syncStorage, "getStoredPrompts").mockResolvedValue([])
    vi.spyOn(syncStorage, "saveStoredPrompts").mockResolvedValue(undefined)
    vi.spyOn(syncStorage, "getSyncQueue").mockResolvedValue({
      created: [],
      updated: [],
      deletedIds: []
    })
    vi.spyOn(syncStorage, "saveSyncQueue").mockResolvedValue(undefined)

    render(<SettingsPage onBack={vi.fn()} />)

    const fileInput = screen.getByTestId("import-json-file-input")
    const mixedJson = JSON.stringify([
      { title: "Valid One", body: "Good body" },
      { title: "", body: "Invalid prompt" }
    ])
    const file = new File([mixedJson], "mixed.json", {
      type: "application/json"
    })

    fireEvent.change(fileInput, { target: { files: [file] } })

    expect(
      await screen.findByText(
        "Successfully imported 1 prompt(s) (1 skipped due to invalid format)."
      )
    ).toBeInTheDocument()
  })

  it("displays error message when importing invalid JSON file", async () => {
    render(<SettingsPage onBack={vi.fn()} />)

    const fileInput = screen.getByTestId("import-json-file-input")
    const corruptedFile = new File(["{not valid json"], "corrupted.json", {
      type: "application/json"
    })

    fireEvent.change(fileInput, { target: { files: [corruptedFile] } })

    expect(
      await screen.findByText("Invalid JSON file format.")
    ).toBeInTheDocument()
  })
})
