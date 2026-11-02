import { create } from "zustand"

import {
  getTheme,
  getThemePreference,
  setThemePreference as setStoredThemePreference,
  subscribeThemeChange,
  type ThemeMode,
  type ThemePreference
} from "../utils/theme"

export interface ThemeStoreState {
  mode: ThemeMode
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
  setMode: (mode: ThemeMode) => void
  toggleTheme: () => ThemeMode
  syncFromUtils: () => void
  reset: () => void
}

export const useThemeStore = create<ThemeStoreState>((set, get) => ({
  mode: getTheme(),
  preference: getThemePreference(),
  setPreference: (preference: ThemePreference) => {
    setStoredThemePreference(preference)
    set({
      preference,
      mode: getTheme()
    })
  },
  setMode: (mode: ThemeMode) => {
    setStoredThemePreference(mode)
    set({
      preference: mode,
      mode
    })
  },
  toggleTheme: () => {
    const next: ThemeMode = get().mode === "dark" ? "light" : "dark"
    get().setPreference(next)
    return next
  },
  syncFromUtils: () => {
    set({
      mode: getTheme(),
      preference: getThemePreference()
    })
  },
  reset: () => {
    set({
      mode: "light",
      preference: "system"
    })
  }
}))

// Auto-sync store when theme changes externally (system theme change, storage, etc.)
if (typeof window !== "undefined") {
  subscribeThemeChange((nextTheme) => {
    useThemeStore.setState({
      mode: nextTheme,
      preference: getThemePreference()
    })
  })
}
