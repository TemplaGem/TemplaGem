import { create } from "zustand"

import {
  ACCESS_TOKEN_STORAGE_KEY,
  logout as apiLogout,
  getAccessToken,
  getRefreshToken,
  GUEST_MODE_STORAGE_KEY,
  isTokenExpired,
  LEGACY_ACCESS_TOKEN_STORAGE_KEY,
  LEGACY_REFRESH_TOKEN_STORAGE_KEY,
  REFRESH_TOKEN_STORAGE_KEY,
  setAccessToken as setStoredAccessToken,
  setRefreshToken as setStoredRefreshToken,
  subscribeAuthChange
} from "../utils/auth"

export interface AuthStoreState {
  isAuthenticated: boolean
  isGuestMode: boolean
  accessToken: string | null
  refreshToken: string | null

  // Actions
  setTokens: (access: string | null, refresh?: string | null) => void
  setGuestMode: (enabled: boolean) => void
  handleContinueOffline: () => void
  handleAuthSuccess: () => void
  logout: (baseUrl?: string) => Promise<void>
  syncTokensFromStorage: () => Promise<void>
  reset: () => void
}

function getInitialGuestMode(): boolean {
  if (typeof window !== "undefined" && window.localStorage) {
    const stored = window.localStorage.getItem(GUEST_MODE_STORAGE_KEY)
    if (stored !== null) {
      return stored === "true"
    }
  }
  return true
}

export const useAuthStore = create<AuthStoreState>((set, get) => {
  const initialAccess = getAccessToken()
  const initialRefresh = getRefreshToken()
  const initialAuth = Boolean(initialAccess || initialRefresh)

  return {
    isAuthenticated: initialAuth,
    isGuestMode: getInitialGuestMode(),
    accessToken: initialAccess,
    refreshToken: initialRefresh,

    setTokens: (access: string | null, refresh: string | null = null) => {
      setStoredAccessToken(access)
      if (refresh !== undefined && refresh !== null) {
        setStoredRefreshToken(refresh)
      }
      const isAuth = Boolean(access || refresh || getRefreshToken())
      set({
        accessToken: access,
        refreshToken: refresh ?? getRefreshToken(),
        isAuthenticated: isAuth
      })
    },

    setGuestMode: (enabled: boolean) => {
      set({ isGuestMode: enabled })
      if (typeof window !== "undefined" && window.localStorage) {
        if (enabled) {
          window.localStorage.setItem(GUEST_MODE_STORAGE_KEY, "true")
        } else {
          window.localStorage.removeItem(GUEST_MODE_STORAGE_KEY)
        }
      }
      if (typeof chrome !== "undefined" && chrome.storage?.local) {
        if (enabled) {
          void chrome.storage.local.set({ [GUEST_MODE_STORAGE_KEY]: true })
        } else {
          void chrome.storage.local.remove(GUEST_MODE_STORAGE_KEY)
        }
      }
    },

    handleContinueOffline: () => {
      get().setGuestMode(true)
    },

    handleAuthSuccess: () => {
      const access = getAccessToken()
      const refresh = getRefreshToken()
      set({
        isAuthenticated: true,
        isGuestMode: false,
        accessToken: access,
        refreshToken: refresh
      })
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(GUEST_MODE_STORAGE_KEY)
      }
      if (typeof chrome !== "undefined" && chrome.storage?.local) {
        void chrome.storage.local.remove(GUEST_MODE_STORAGE_KEY)
      }
    },

    logout: async (baseUrl?: string) => {
      try {
        await apiLogout(baseUrl)
      } finally {
        set({
          isAuthenticated: false,
          accessToken: null,
          refreshToken: null,
          isGuestMode: true
        })
      }
    },

    syncTokensFromStorage: async () => {
      const localAccess = getAccessToken()
      const localRefresh = getRefreshToken()
      if (localRefresh) {
        setStoredRefreshToken(localRefresh)
      }
      if (localAccess) {
        setStoredAccessToken(localAccess)
      }

      if (
        !localAccess &&
        !localRefresh &&
        typeof chrome !== "undefined" &&
        chrome.storage?.local
      ) {
        try {
          const stored = await chrome.storage.local.get([
            ACCESS_TOKEN_STORAGE_KEY,
            LEGACY_ACCESS_TOKEN_STORAGE_KEY,
            REFRESH_TOKEN_STORAGE_KEY,
            LEGACY_REFRESH_TOKEN_STORAGE_KEY,
            GUEST_MODE_STORAGE_KEY
          ])
          if (stored?.[GUEST_MODE_STORAGE_KEY] === true) {
            set({ isGuestMode: true })
          }
          const rawAccess =
            stored?.[ACCESS_TOKEN_STORAGE_KEY] ??
            stored?.[LEGACY_ACCESS_TOKEN_STORAGE_KEY]
          const storedAccess =
            typeof rawAccess === "string" && !isTokenExpired(rawAccess)
              ? rawAccess
              : null
          const rawRefresh =
            stored?.[REFRESH_TOKEN_STORAGE_KEY] ??
            stored?.[LEGACY_REFRESH_TOKEN_STORAGE_KEY]
          const storedRefresh =
            typeof rawRefresh === "string" && !isTokenExpired(rawRefresh)
              ? rawRefresh
              : null

          if (storedRefresh) {
            setStoredRefreshToken(storedRefresh)
          }
          if (storedAccess) {
            setStoredAccessToken(storedAccess)
          }
          if (storedAccess || storedRefresh) {
            set({
              isAuthenticated: true,
              isGuestMode: false,
              accessToken: storedAccess,
              refreshToken: storedRefresh
            })
          } else {
            set({
              isAuthenticated: false,
              isGuestMode: true
            })
            if (typeof chrome !== "undefined" && chrome.storage?.local) {
              void chrome.storage.local.set({ [GUEST_MODE_STORAGE_KEY]: true })
            }
          }
        } catch {
          // Ignore storage read error
        }
      }
    },

    reset: () => {
      const access = getAccessToken()
      const refresh = getRefreshToken()
      set({
        isAuthenticated: Boolean(access || refresh),
        isGuestMode: getInitialGuestMode(),
        accessToken: access,
        refreshToken: refresh
      })
    }
  }
})

// Wire up subscribeAuthChange from auth.ts
if (typeof window !== "undefined") {
  subscribeAuthChange((isAuth) => {
    useAuthStore.setState({
      isAuthenticated: isAuth,
      accessToken: getAccessToken(),
      refreshToken: getRefreshToken()
    })
  })
}

export function initAuthStorageListener(): () => void {
  const handleStorageChanged = (
    changes: Record<string, chrome.storage.StorageChange>
  ) => {
    if (
      ACCESS_TOKEN_STORAGE_KEY in changes ||
      REFRESH_TOKEN_STORAGE_KEY in changes
    ) {
      const nextAccess = changes[ACCESS_TOKEN_STORAGE_KEY]?.newValue
      const nextRefresh = changes[REFRESH_TOKEN_STORAGE_KEY]?.newValue
      if (typeof nextAccess === "string" && !isTokenExpired(nextAccess)) {
        useAuthStore.setState({
          isAuthenticated: true,
          accessToken: nextAccess
        })
      } else if (
        typeof nextRefresh === "string" &&
        !isTokenExpired(nextRefresh)
      ) {
        useAuthStore.setState({
          isAuthenticated: true,
          refreshToken: nextRefresh
        })
      } else if (
        nextAccess === undefined &&
        nextRefresh === undefined &&
        !getAccessToken() &&
        !getRefreshToken()
      ) {
        useAuthStore.setState({
          isAuthenticated: false,
          accessToken: null,
          refreshToken: null
        })
      }
    }
    if (GUEST_MODE_STORAGE_KEY in changes) {
      const nextGuest = changes[GUEST_MODE_STORAGE_KEY]?.newValue
      if (typeof nextGuest === "boolean") {
        useAuthStore.setState({ isGuestMode: nextGuest })
      }
    }
  }

  if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener(handleStorageChanged)
    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChanged)
    }
  }

  return () => {}
}
