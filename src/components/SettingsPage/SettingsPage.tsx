import React, { useEffect, useState } from "react"
import {
  MdArrowBack,
  MdDarkMode,
  MdDeleteForever,
  MdFileDownload,
  MdFileUpload,
  MdLightMode,
  MdLogout,
  MdPersonRemove,
  MdPlayCircleOutline
} from "react-icons/md"

import Btn from "~src/components/ui/Btn/Btn"
import { logout } from "~src/utils/auth"
import {
  getTheme,
  getThemePreference,
  setThemePreference,
  subscribeThemeChange,
  type ThemeMode,
  type ThemePreference
} from "~src/utils/theme"

import BackendBadge from "../BackendBadge/BackendBadge"
import DeleteAllPromptsModal from "./DeleteAllPromptsModal"
import DeleteUserModal from "./DeleteUserModal"
import css from "./SettingsPage.module.scss"
import { useEasterEgg } from "./useEasterEgg"
import { useJsonImportExport } from "./useJsonImportExport"

interface SettingsPageProps {
  onBack: () => void
  isAuthenticated?: boolean
  onOpenAuth?: () => void
  onOpenTutorial?: () => void
  onPromptsChanged?: () => void
}

export default function SettingsPage({
  onBack,
  isAuthenticated = false,
  onOpenAuth,
  onOpenTutorial,
  onPromptsChanged
}: SettingsPageProps) {
  const [theme, setThemeState] = useState<ThemeMode>(() => getTheme())
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(
    () => getThemePreference()
  )
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false)
  const [isDeletingAll, setIsDeletingAll] = useState(false)
  const [deleteAllSuccess, setDeleteAllSuccess] = useState<string | null>(null)

  const [isDeleteUserModalOpen, setIsDeleteUserModalOpen] = useState(false)
  const [isDeletingUser, setIsDeletingUser] = useState(false)

  const { isTriggered: showBackendInfo, handleTriggerClick: handleTitleClick } =
    useEasterEgg(5, 1500)

  useEffect(() => {
    setThemePreferenceState(getThemePreference())
    return subscribeThemeChange((nextTheme) => {
      setThemeState(nextTheme)
      setThemePreferenceState(getThemePreference())
    })
  }, [])

  const isDark = theme === "dark"
  const isOperationBusy = isLoggingOut || isDeletingAll || isDeletingUser

  const {
    isExporting,
    isImporting,
    dataSuccess,
    dataError,
    fileInputRef,
    handleExport,
    handleImportClick,
    handleFileChange
  } = useJsonImportExport({
    isBusy: isOperationBusy,
    onPromptsChanged
  })

  const isBusy = isOperationBusy || isExporting || isImporting

  const handleSelectPreference = (pref: ThemePreference) => {
    setThemePreference(pref)
    setThemePreferenceState(pref)
    setThemeState(getTheme())
  }

  const handleLogout = async () => {
    if (isBusy) return
    setIsLoggingOut(true)
    try {
      await logout()
      onBack()
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <section
      className={css.settingsPage}
      aria-label="Settings">
      <div className={css.topBar}>
        <h2
          className={css.pageTitle}
          onClick={handleTitleClick}
          title="Settings">
          Settings
        </h2>
        <button
          type="button"
          className={css.backBtn}
          onClick={onBack}>
          <MdArrowBack size={15} />
          <span>Back</span>
        </button>
      </div>

      <div className={css.card}>
        <span className={css.sectionLabel}>Appearance</span>
        <div className={css.settingRow}>
          <div className={css.settingInfo}>
            <div className={css.themeIconWrapper}>
              {isDark ? <MdDarkMode size={18} /> : <MdLightMode size={18} />}
            </div>
            <div className={css.settingTextGroup}>
              <span className={css.settingTitle}>Theme</span>
              <span className={css.settingSubtitle}>
                {themePreference === "system"
                  ? `System (${isDark ? "Dark" : "Light"})`
                  : isDark
                    ? "Dark mode is enabled"
                    : "Light mode is enabled"}
              </span>
            </div>
          </div>

          <div
            className={css.themeSegmentControl}
            role="group"
            aria-label="Theme selection">
            <button
              type="button"
              className={`${css.themeSegmentBtn} ${themePreference === "system" ? css.themeSegmentBtnActive : ""}`}
              onClick={() => handleSelectPreference("system")}
              aria-pressed={themePreference === "system"}>
              Auto
            </button>
            <button
              type="button"
              className={`${css.themeSegmentBtn} ${themePreference === "light" ? css.themeSegmentBtnActive : ""}`}
              onClick={() => handleSelectPreference("light")}
              aria-pressed={themePreference === "light"}>
              Light
            </button>
            <button
              type="button"
              className={`${css.themeSegmentBtn} ${themePreference === "dark" ? css.themeSegmentBtnActive : ""}`}
              onClick={() => handleSelectPreference("dark")}
              aria-pressed={themePreference === "dark"}>
              Dark
            </button>
          </div>
        </div>
      </div>

      {onOpenTutorial && (
        <div className={css.card}>
          <span className={css.sectionLabel}>Guide & Tutorial</span>
          <div className={css.settingRow}>
            <div className={css.settingTextGroup}>
              <span className={css.settingTitle}>Watch Walkthrough</span>
              <span className={css.settingSubtitle}>
                Animated motion graphics guide & tips
              </span>
            </div>
            <Btn
              type="button"
              styleType="secondary"
              onClick={onOpenTutorial}
              aria-label="Replay Onboarding Guide">
              <MdPlayCircleOutline size={16} />
              <span>Watch</span>
            </Btn>
          </div>
        </div>
      )}

      {showBackendInfo && (
        <div className={css.card}>
          <span className={css.sectionLabel}>Server Connection</span>
          <div className={css.backendRow}>
            <div className={css.settingTextGroup}>
              <span className={css.settingTitle}>API Backend</span>
              <span className={css.settingSubtitle}>
                Connected server URL and health status
              </span>
            </div>
            <BackendBadge />
          </div>
        </div>
      )}

      <div className={css.card}>
        <span className={css.sectionLabel}>Data & Backup</span>
        {dataSuccess && <div className={css.successBox}>{dataSuccess}</div>}
        {dataError && <div className={css.errorBox}>{dataError}</div>}
        <div className={css.settingRow}>
          <div className={css.settingTextGroup}>
            <span className={css.settingTitle}>Export Prompts</span>
            <span className={css.settingSubtitle}>
              Download all prompts as a JSON file
            </span>
          </div>
          <Btn
            type="button"
            styleType="secondary"
            onClick={handleExport}
            disabled={isBusy}
            aria-label="Export prompts to JSON">
            <MdFileDownload size={16} />
            <span>{isExporting ? "Exporting..." : "Export JSON"}</span>
          </Btn>
        </div>

        <div className={css.settingRow}>
          <div className={css.settingTextGroup}>
            <span className={css.settingTitle}>Import Prompts</span>
            <span className={css.settingSubtitle}>
              Load prompts from a JSON backup file
            </span>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json,application/json"
            style={{ display: "none" }}
            aria-label="Upload JSON file"
            data-testid="import-json-file-input"
          />
          <Btn
            type="button"
            styleType="secondary"
            onClick={handleImportClick}
            disabled={isBusy}
            aria-label="Import prompts from JSON">
            <MdFileUpload size={16} />
            <span>{isImporting ? "Importing..." : "Import JSON"}</span>
          </Btn>
        </div>
      </div>

      {!isAuthenticated && onOpenAuth && (
        <div className={css.card}>
          <span className={css.sectionLabel}>Account</span>
          <div className={css.settingRow}>
            <div className={css.settingTextGroup}>
              <span className={css.settingTitle}>Offline Mode</span>
              <span className={css.settingSubtitle}>
                Prompts are saved locally. Sign in to enable cloud sync.
              </span>
            </div>
            <Btn
              type="button"
              styleType="primary"
              onClick={onOpenAuth}
              className={css.modalActionBtn}>
              Sign In
            </Btn>
          </div>
        </div>
      )}

      {isAuthenticated && (
        <>
          <div className={css.card}>
            <span className={css.sectionLabel}>Danger Zone</span>
            {deleteAllSuccess && (
              <div className={css.successBox}>{deleteAllSuccess}</div>
            )}
            <button
              type="button"
              className={css.deleteAllBtn}
              onClick={() => setIsConfirmModalOpen(true)}
              disabled={isBusy}>
              <MdDeleteForever size={17} />
              <span>Delete all prompts</span>
            </button>
            <button
              type="button"
              className={css.deleteAllBtn}
              onClick={() => setIsDeleteUserModalOpen(true)}
              disabled={isBusy}>
              <MdPersonRemove size={17} />
              <span>Delete account</span>
            </button>
          </div>

          <div className={css.card}>
            <span className={css.sectionLabel}>Account</span>
            <button
              type="button"
              className={css.logoutBtn}
              onClick={() => void handleLogout()}
              disabled={isBusy}>
              <MdLogout size={16} />
              <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
            </button>
          </div>
        </>
      )}

      <DeleteAllPromptsModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onSuccess={(msg) => setDeleteAllSuccess(msg)}
        onBusyChange={setIsDeletingAll}
      />

      <DeleteUserModal
        isOpen={isDeleteUserModalOpen}
        onClose={() => setIsDeleteUserModalOpen(false)}
        onAccountDeleted={onBack}
        onBusyChange={setIsDeletingUser}
      />
    </section>
  )
}
