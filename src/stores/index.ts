import { useAuthStore } from "./useAuthStore"
import { usePopupStore } from "./usePopupStore"
import { useThemeStore } from "./useThemeStore"

export * from "./useAuthStore"
export * from "./usePopupStore"
export * from "./useThemeStore"

export function resetAllStores(): void {
  useAuthStore.getState().reset()
  usePopupStore.getState().reset()
  useThemeStore.getState().reset()
}

