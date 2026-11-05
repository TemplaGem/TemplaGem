import { QueryClientProvider } from "@tanstack/react-query"
import { useEffect, useState } from "react"

import AddNewBtn from "~src/components/AddNewBtn/AddNewBtn"
import AuthForm from "~src/components/AuthForm/AuthForm"
import CreatePromptModal from "~src/components/CreatePromptModal/CreatePromptModal"
import Header from "~src/components/Header/Header"
import ListSection from "~src/components/ListSection/ListSection"
import OnboardingModal from "~src/components/OnboardingModal/OnboardingModal"
import SearchField from "~src/components/SearchField/SearchField"
import SettingsPage from "~src/components/SettingsPage/SettingsPage"
import { createDefaultQueryClient } from "~src/contents/helpers/gemini-query-client"
import { PROMPTS_QUERY_KEY } from "~src/hooks/usePromptSync"
import { syncPrompts } from "~src/services/sync.service"
import {
  initAuthStorageListener,
  useAuthStore,
  usePopupStore,
  useThemeStore
} from "~src/stores"
import { GUEST_MODE_STORAGE_KEY } from "~src/utils/auth"
import { checkOnboardingCompleted } from "~src/utils/onboarding"

import "./popup.scss"

export { GUEST_MODE_STORAGE_KEY }

export default function Popup() {
  const [queryClient] = useState(() => createDefaultQueryClient())

  // Zustand stores for UI, Auth and Theme
  const theme = useThemeStore((s) => s.mode)

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const handleAuthSuccess = useAuthStore((s) => s.handleAuthSuccess)
  const handleContinueOffline = useAuthStore((s) => s.handleContinueOffline)

  const isSettingsOpen = usePopupStore((s) => s.isSettingsOpen)
  const setSettingsOpen = usePopupStore((s) => s.setSettingsOpen)
  const isCreateModalOpen = usePopupStore((s) => s.isCreateModalOpen)
  const setCreateModalOpen = usePopupStore((s) => s.setCreateModalOpen)
  const isOnboardingOpen = usePopupStore((s) => s.isOnboardingOpen)
  const setOnboardingOpen = usePopupStore((s) => s.setOnboardingOpen)
  const showAuthForm = usePopupStore((s) => s.showAuthForm)
  const setShowAuthForm = usePopupStore((s) => s.setShowAuthForm)
  const searchQuery = usePopupStore((s) => s.searchQuery)
  const setSearchQuery = usePopupStore((s) => s.setSearchQuery)
  const resetFilters = usePopupStore((s) => s.resetFilters)
  const openAuthForm = usePopupStore((s) => s.openAuthForm)
  const openTutorial = usePopupStore((s) => s.openTutorial)

  useEffect(() => {
    void checkOnboardingCompleted().then((completed) => {
      if (!completed) {
        setOnboardingOpen(true)
      }
    })
  }, [setOnboardingOpen])

  useEffect(() => {
    // Sync tokens between localStorage and chrome.storage.local
    void useAuthStore.getState().syncTokensFromStorage()

    // Listen to chrome.storage changes for auth tokens and guest mode
    const unsubStorage = initAuthStorageListener()

    return () => {
      unsubStorage()
    }
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      void syncPrompts({ queryClient }).catch(() => null)
    }

    const handleOnline = () => {
      if (isAuthenticated) {
        void syncPrompts({ queryClient }).catch(() => null)
      }
    }

    if (typeof window !== "undefined") {
      window.addEventListener("online", handleOnline)
      return () => {
        window.removeEventListener("online", handleOnline)
      }
    }
  }, [isAuthenticated, queryClient])

  return (
    <QueryClientProvider client={queryClient}>
      <div
        className={"popup"}
        data-theme={theme}>
        <Header
          isSettingsOpen={isSettingsOpen}
          onSettingsClick={() => setSettingsOpen(!isSettingsOpen)}
          onHelpClick={() => setOnboardingOpen(true)}
        />
        {isSettingsOpen ? (
          <SettingsPage
            isAuthenticated={isAuthenticated}
            onBack={() => setSettingsOpen(false)}
            onOpenTutorial={openTutorial}
            onOpenAuth={openAuthForm}
            onPromptsChanged={() => {
              void queryClient.invalidateQueries({
                queryKey: PROMPTS_QUERY_KEY
              })
            }}
          />
        ) : showAuthForm ? (
          <AuthForm
            onAuthSuccess={() => {
              handleAuthSuccess()
              setShowAuthForm(false)
            }}
            onContinueOffline={() => {
              handleContinueOffline()
              setShowAuthForm(false)
            }}
          />
        ) : (
          <>
            <SearchField
              value={searchQuery}
              onSearch={(query) => setSearchQuery(query)}
            />
            <ListSection
              searchQuery={searchQuery}
              onClearFilters={resetFilters}
            />
            <AddNewBtn onClick={() => setCreateModalOpen(true)} />
            <CreatePromptModal
              isOpen={isCreateModalOpen}
              onClose={() => setCreateModalOpen(false)}
            />
          </>
        )}
        <OnboardingModal
          isOpen={isOnboardingOpen}
          onClose={() => setOnboardingOpen(false)}
        />
      </div>
    </QueryClientProvider>
  )
}
