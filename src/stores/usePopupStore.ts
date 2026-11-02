import { create } from "zustand"

import type { IPrompt } from "../types"
import {
  getStoredSortOption,
  setStoredSortOption,
  type SortOption
} from "../utils/prompt-sort"

export interface PopupStoreState {
  // Navigation & Modals
  isSettingsOpen: boolean
  isCreateModalOpen: boolean
  isOnboardingOpen: boolean
  showAuthForm: boolean
  selectedPrompt: IPrompt | null

  // Search & Filtering
  searchQuery: string
  selectedTag: string | null
  sortOption: SortOption

  // Actions
  setSettingsOpen: (open: boolean) => void
  setCreateModalOpen: (open: boolean) => void
  setOnboardingOpen: (open: boolean) => void
  setShowAuthForm: (show: boolean) => void
  setSelectedPrompt: (prompt: IPrompt | null) => void
  setSearchQuery: (query: string) => void
  setSelectedTag: (tag: string | null) => void
  setSortOption: (sort: SortOption) => void
  resetFilters: () => void
  openAuthForm: () => void
  openTutorial: () => void
  reset: () => void
}

const initialPopupState = {
  isSettingsOpen: false,
  isCreateModalOpen: false,
  isOnboardingOpen: false,
  showAuthForm: false,
  selectedPrompt: null,
  searchQuery: "",
  selectedTag: null
}

export const usePopupStore = create<PopupStoreState>((set) => ({
  ...initialPopupState,
  sortOption: getStoredSortOption(),

  setSettingsOpen: (open: boolean) => set({ isSettingsOpen: open }),
  setCreateModalOpen: (open: boolean) => set({ isCreateModalOpen: open }),
  setOnboardingOpen: (open: boolean) => set({ isOnboardingOpen: open }),
  setShowAuthForm: (show: boolean) => set({ showAuthForm: show }),
  setSelectedPrompt: (prompt: IPrompt | null) =>
    set({ selectedPrompt: prompt }),
  setSearchQuery: (query: string) => set({ searchQuery: query }),
  setSelectedTag: (tag: string | null) => set({ selectedTag: tag }),
  setSortOption: (sort: SortOption) => {
    setStoredSortOption(sort)
    set({ sortOption: sort })
  },
  resetFilters: () => set({ searchQuery: "", selectedTag: null }),
  openAuthForm: () => set({ isSettingsOpen: false, showAuthForm: true }),
  openTutorial: () => set({ isSettingsOpen: false, isOnboardingOpen: true }),
  reset: () => set({ ...initialPopupState, sortOption: getStoredSortOption() })
}))
