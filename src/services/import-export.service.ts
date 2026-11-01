import { invalidatePromptsCache } from "../prompts-api"
import type { IPrompt, SyncPromptItemDto } from "../types"
import { generateTempId, type EnqueueCreatePromptInput } from "./sync-queue"
import {
  getStoredPrompts,
  getSyncQueue,
  saveStoredPrompts,
  saveSyncQueue
} from "./sync-storage"
import { scheduleSync } from "./sync.service"

export interface ExportedPromptsData {
  version: number
  appName: string
  exportedAt: string
  totalPrompts: number
  prompts: Array<{
    title: string
    body: string
    tags: string[]
    icon?: string
    access?: "public" | "private" | "link"
    createdAt?: string
    updatedAt?: string
  }>
}

export interface ParsedPromptsResult {
  valid: EnqueueCreatePromptInput[]
  invalidCount: number
  totalFound: number
  errors: string[]
}

export interface ImportPromptsResult {
  importedCount: number
  skippedCount: number
  totalFound: number
  importedPrompts: IPrompt[]
}

/**
 * Serializes an array of prompts to formatted JSON string.
 */
export function exportPromptsToJson(prompts: IPrompt[]): string {
  const data: ExportedPromptsData = {
    version: 1,
    appName: "TemplaGem",
    exportedAt: new Date().toISOString(),
    totalPrompts: prompts.length,
    prompts: prompts.map((p) => ({
      title: p.title,
      body: p.body,
      tags: Array.isArray(p.tags) ? p.tags : [],
      icon: p.icon ?? "default",
      access: p.access ?? "private",
      createdAt:
        p.createdAt instanceof Date
          ? p.createdAt.toISOString()
          : typeof p.createdAt === "string"
            ? p.createdAt
            : undefined,
      updatedAt:
        p.updatedAt instanceof Date
          ? p.updatedAt.toISOString()
          : typeof p.updatedAt === "string"
            ? p.updatedAt
            : undefined
    }))
  }
  return JSON.stringify(data, null, 2)
}

/**
 * Triggers a file download containing the exported prompts in JSON format.
 */
export function downloadPromptsFile(
  prompts: IPrompt[],
  customFilename?: string
): void {
  const jsonString = exportPromptsToJson(prompts)
  const blob = new Blob([jsonString], { type: "application/json" })
  const dateStr = new Date().toISOString().split("T")[0]
  const filename = customFilename || `templagem-prompts-${dateStr}.json`

  if (typeof window !== "undefined" && typeof document !== "undefined") {
    let url = ""
    const urlApi =
      typeof window !== "undefined" && window.URL
        ? window.URL
        : typeof URL !== "undefined"
          ? URL
          : null

    if (urlApi && typeof urlApi.createObjectURL === "function") {
      try {
        url = urlApi.createObjectURL(blob)
      } catch {
        url = `data:application/json;charset=utf-8,${encodeURIComponent(jsonString)}`
      }
    } else {
      url = `data:application/json;charset=utf-8,${encodeURIComponent(jsonString)}`
    }

    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.style.display = "none"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)

    if (
      typeof URL !== "undefined" &&
      typeof URL.revokeObjectURL === "function" &&
      url.startsWith("blob:")
    ) {
      URL.revokeObjectURL(url)
    }
  }
}

/**
 * Parses and validates prompts from a JSON string.
 * Supports { prompts: [...] }, { data: [...] }, { items: [...] }, or raw array [...].
 */
export function parsePromptsFromJson(jsonString: string): ParsedPromptsResult {
  if (!jsonString || !jsonString.trim()) {
    throw new Error("The file is empty.")
  }

  let rawData: unknown
  try {
    rawData = JSON.parse(jsonString)
  } catch {
    throw new Error("Invalid JSON file format.")
  }

  let rawList: unknown[] = []
  if (Array.isArray(rawData)) {
    rawList = rawData
  } else if (
    rawData &&
    typeof rawData === "object" &&
    "prompts" in rawData &&
    Array.isArray((rawData as { prompts: unknown }).prompts)
  ) {
    rawList = (rawData as { prompts: unknown[] }).prompts
  } else if (
    rawData &&
    typeof rawData === "object" &&
    "data" in rawData &&
    Array.isArray((rawData as { data: unknown }).data)
  ) {
    rawList = (rawData as { data: unknown[] }).data
  } else if (
    rawData &&
    typeof rawData === "object" &&
    "items" in rawData &&
    Array.isArray((rawData as { items: unknown }).items)
  ) {
    rawList = (rawData as { items: unknown[] }).items
  } else {
    throw new Error(
      "Invalid format: expected a JSON array or an object containing a 'prompts' array."
    )
  }

  const valid: EnqueueCreatePromptInput[] = []
  const errors: string[] = []
  let invalidCount = 0

  rawList.forEach((item, index) => {
    if (!item || typeof item !== "object") {
      invalidCount += 1
      errors.push(`Item #${index + 1} is not a valid prompt object.`)
      return
    }

    const candidate = item as Record<string, unknown>
    const rawTitle = candidate.title
    const rawBody = candidate.body

    if (typeof rawTitle !== "string" || rawTitle.trim().length === 0) {
      invalidCount += 1
      errors.push(`Item #${index + 1} is missing a valid title.`)
      return
    }

    if (typeof rawBody !== "string" || rawBody.trim().length === 0) {
      invalidCount += 1
      errors.push(`Item #${index + 1} is missing a valid body.`)
      return
    }

    const title = rawTitle.trim().slice(0, 100)
    const body = rawBody.trim().slice(0, 10000)

    let tags: string[] = []
    if (Array.isArray(candidate.tags)) {
      tags = candidate.tags
        .filter(
          (t): t is string => typeof t === "string" && t.trim().length > 0
        )
        .map((t) => t.trim().slice(0, 30))
        .slice(0, 10)
    } else if (typeof candidate.tags === "string") {
      tags = candidate.tags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0)
        .map((t) => t.slice(0, 30))
        .slice(0, 10)
    }

    let icon = "default"
    if (
      typeof candidate.icon === "string" &&
      candidate.icon.trim().length > 0
    ) {
      icon = candidate.icon.trim().slice(0, 50)
    }

    let access: "public" | "private" | "link" = "private"
    if (
      candidate.access === "public" ||
      candidate.access === "private" ||
      candidate.access === "link"
    ) {
      access = candidate.access
    }

    valid.push({
      title,
      body,
      tags,
      icon,
      access
    })
  })

  return {
    valid,
    invalidCount,
    totalFound: rawList.length,
    errors
  }
}

/**
 * Atomically saves an array of imported prompts to storage and queues them for backend synchronization.
 */
export async function importPromptsBatch(
  inputs: EnqueueCreatePromptInput[]
): Promise<IPrompt[]> {
  if (inputs.length === 0) {
    return []
  }

  const existingPrompts = await getStoredPrompts()
  const now = new Date().toISOString()
  const newPrompts: IPrompt[] = []
  const syncItems: SyncPromptItemDto[] = []

  for (const input of inputs) {
    const clientTempId = input.clientTempId || generateTempId()
    const prompt: IPrompt = {
      _id: clientTempId,
      id: clientTempId,
      clientTempId,
      title: input.title.trim(),
      body: input.body,
      tags: input.tags ?? [],
      icon: input.icon ?? "default",
      access: input.access ?? "private",
      createdAt: now,
      updatedAt: now
    }
    newPrompts.push(prompt)
    syncItems.push({
      clientTempId,
      title: prompt.title,
      body: prompt.body,
      tags: prompt.tags,
      icon: prompt.icon,
      access: prompt.access,
      createdAt: now,
      updatedAt: now
    })
  }

  // Prepend imported prompts to existing list
  const updatedPrompts = [...newPrompts, ...existingPrompts]
  await saveStoredPrompts(updatedPrompts)

  // Enqueue in sync queue for background server sync
  const queue = await getSyncQueue()
  queue.created.push(...syncItems)
  await saveSyncQueue(queue)

  invalidatePromptsCache()
  scheduleSync(1500)

  return newPrompts
}

/**
 * Parses and imports prompts from a JSON string into local storage and sync queue.
 */
export async function importPromptsFromJson(
  jsonString: string
): Promise<ImportPromptsResult> {
  const { valid, invalidCount, totalFound } = parsePromptsFromJson(jsonString)

  if (totalFound === 0) {
    throw new Error("No prompts found in the imported file.")
  }

  if (valid.length === 0) {
    throw new Error("No valid prompts found in the imported file.")
  }

  const importedPrompts = await importPromptsBatch(valid)

  return {
    importedCount: importedPrompts.length,
    skippedCount: invalidCount,
    totalFound,
    importedPrompts
  }
}
