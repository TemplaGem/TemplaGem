import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  initAuthStorageListener,
  resetAllStores,
  useAuthStore,
  usePopupStore,
  useThemeStore
} from "../stores"
import type { IPrompt } from "../types"
import * as authModule from "../utils/auth"
import * as themeModule from "../utils/theme"

describe("Zustand Stores", () => {
  beforeEach(() => {
    resetAllStores()
    localStorage.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    resetAllStores()
    localStorage.clear()
    vi.restoreAllMocks()
  })

  describe("usePopupStore", () => {
    it("manages modal open/close states and navigation shortcuts", () => {
      const store = usePopupStore.getState()
      expect(store.isSettingsOpen).toBe(false)
      expect(store.isCreateModalOpen).toBe(false)
      expect(store.isOnboardingOpen).toBe(false)
      expect(store.showAuthForm).toBe(false)

      store.setSettingsOpen(true)
      expect(usePopupStore.getState().isSettingsOpen).toBe(true)

      store.setCreateModalOpen(true)
      expect(usePopupStore.getState().isCreateModalOpen).toBe(true)

      store.setOnboardingOpen(true)
      expect(usePopupStore.getState().isOnboardingOpen).toBe(true)

      store.setShowAuthForm(true)
      expect(usePopupStore.getState().showAuthForm).toBe(true)

      // Test openAuthForm (closes settings, opens auth form)
      store.setSettingsOpen(true)
      store.openAuthForm()
      expect(usePopupStore.getState().isSettingsOpen).toBe(false)
      expect(usePopupStore.getState().showAuthForm).toBe(true)

      // Test openTutorial (closes settings, opens onboarding)
      store.setSettingsOpen(true)
      store.openTutorial()
      expect(usePopupStore.getState().isSettingsOpen).toBe(false)
      expect(usePopupStore.getState().isOnboardingOpen).toBe(true)
    })

    it("manages search query, tag filtering, sorting, and reset", () => {
      const store = usePopupStore.getState()
      expect(store.searchQuery).toBe("")
      expect(store.selectedTag).toBeNull()

      store.setSearchQuery("summarize")
      store.setSelectedTag("productivity")
      store.setSortOption("title-asc")

      expect(usePopupStore.getState().searchQuery).toBe("summarize")
      expect(usePopupStore.getState().selectedTag).toBe("productivity")
      expect(usePopupStore.getState().sortOption).toBe("title-asc")

      store.resetFilters()
      expect(usePopupStore.getState().searchQuery).toBe("")
      expect(usePopupStore.getState().selectedTag).toBeNull()
      // sortOption should remain preserved on filter reset
      expect(usePopupStore.getState().sortOption).toBe("title-asc")

      const samplePrompt: IPrompt = {
        _id: "test-id",
        title: "Test",
        body: "Test Body",
        tags: []
      }
      store.setSelectedPrompt(samplePrompt)
      expect(usePopupStore.getState().selectedPrompt).toEqual(samplePrompt)

      store.reset()
      expect(usePopupStore.getState().selectedPrompt).toBeNull()
      expect(usePopupStore.getState().searchQuery).toBe("")
    })
  })

  describe("useThemeStore", () => {
    it("updates preference and mode and synchronizes with theme utility", () => {
      const store = useThemeStore.getState()
      expect(store.mode).toBeDefined()
      expect(store.preference).toBeDefined()

      store.setPreference("dark")
      expect(useThemeStore.getState().preference).toBe("dark")
      expect(useThemeStore.getState().mode).toBe("dark")
      expect(document.documentElement.getAttribute("data-theme")).toBe("dark")

      store.setPreference("light")
      expect(useThemeStore.getState().preference).toBe("light")
      expect(useThemeStore.getState().mode).toBe("light")
      expect(document.documentElement.getAttribute("data-theme")).toBe("light")

      const nextTheme = store.toggleTheme()
      expect(nextTheme).toBe("dark")
      expect(useThemeStore.getState().mode).toBe("dark")
    })

    it("reacts to external theme preference changes via theme utility", () => {
      themeModule.setThemePreference("dark")
      expect(useThemeStore.getState().mode).toBe("dark")
      expect(useThemeStore.getState().preference).toBe("dark")

      themeModule.setThemePreference("light")
      expect(useThemeStore.getState().mode).toBe("light")
      expect(useThemeStore.getState().preference).toBe("light")
    })
  })

  describe("useAuthStore", () => {
    it("handles setting tokens, guest mode, and logout", async () => {
      const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }))
      const payload = btoa(
        JSON.stringify({
          email: "test@example.com",
          exp: Math.floor(Date.now() / 1000) + 3600
        })
      )
      const validToken = `${header}.${payload}.sig`

      const store = useAuthStore.getState()
      store.setTokens(validToken, "refresh-token-123")

      expect(useAuthStore.getState().isAuthenticated).toBe(true)
      expect(useAuthStore.getState().accessToken).toBe(validToken)
      expect(useAuthStore.getState().refreshToken).toBe("refresh-token-123")

      // Test guest mode toggles
      store.setGuestMode(true)
      expect(useAuthStore.getState().isGuestMode).toBe(true)
      expect(localStorage.getItem(authModule.GUEST_MODE_STORAGE_KEY)).toBe(
        "true"
      )

      store.handleAuthSuccess()
      expect(useAuthStore.getState().isGuestMode).toBe(false)
      expect(localStorage.getItem(authModule.GUEST_MODE_STORAGE_KEY)).toBeNull()

      store.handleContinueOffline()
      expect(useAuthStore.getState().isGuestMode).toBe(true)

      // Test logout
      vi.spyOn(authModule, "logout").mockResolvedValue({
        message: "Logged out"
      })
      await useAuthStore.getState().logout()
      expect(useAuthStore.getState().isAuthenticated).toBe(false)
      expect(useAuthStore.getState().accessToken).toBeNull()
      expect(useAuthStore.getState().refreshToken).toBeNull()
    })

    it("syncs with chrome.storage changes via initAuthStorageListener", () => {
      let storageListener:
        | ((changes: Record<string, chrome.storage.StorageChange>) => void)
        | undefined

      const mockAddListener = vi.fn((fn) => {
        storageListener = fn
      })
      const mockRemoveListener = vi.fn()

      vi.stubGlobal("chrome", {
        storage: {
          local: {
            get: vi.fn().mockResolvedValue({}),
            set: vi.fn().mockResolvedValue(undefined),
            remove: vi.fn().mockResolvedValue(undefined)
          },
          onChanged: {
            addListener: mockAddListener,
            removeListener: mockRemoveListener
          }
        }
      })

      const cleanup = initAuthStorageListener()
      expect(mockAddListener).toHaveBeenCalled()

      const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }))
      const payload = btoa(
        JSON.stringify({
          email: "sync@example.com",
          exp: Math.floor(Date.now() / 1000) + 3600
        })
      )
      const validToken = `${header}.${payload}.sig`

      // Simulate chrome storage token arrival
      storageListener?.({
        [authModule.ACCESS_TOKEN_STORAGE_KEY]: {
          newValue: validToken,
          oldValue: null
        }
      })
      expect(useAuthStore.getState().isAuthenticated).toBe(true)
      expect(useAuthStore.getState().accessToken).toBe(validToken)

      // Simulate token removal
      storageListener?.({
        [authModule.ACCESS_TOKEN_STORAGE_KEY]: {
          newValue: undefined,
          oldValue: validToken
        }
      })
      expect(useAuthStore.getState().isAuthenticated).toBe(false)

      cleanup()
      expect(mockRemoveListener).toHaveBeenCalled()
      vi.unstubAllGlobals()
    })
  })
})
