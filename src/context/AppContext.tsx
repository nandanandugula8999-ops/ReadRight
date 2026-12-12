import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { AppSettings, ChildProfile, ScreeningRecord } from '../types'
import { addRecord, clearAllData, deleteRecord, loadDraftChild, loadHistory, loadSettings, saveDraftChild, saveSettings } from '../utils/storage'

interface AppContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  draftChild: ChildProfile | null;
  setDraftChild: (child: ChildProfile | null) => void;
  consentGiven: boolean;
  setConsentGiven: (v: boolean) => void;
  history: ScreeningRecord[];
  saveScreening: (record: ScreeningRecord) => void;
  removeScreening: (id: string) => void;
  wipeAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings())
  const [draftChild, setDraftChildState] = useState<ChildProfile | null>(() => loadDraftChild())
  const [consentGiven, setConsentGiven] = useState(false)
  const [history, setHistory] = useState<ScreeningRecord[]>(() => loadHistory())

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme)
    document.body.classList.toggle('font-opendyslexic', settings.font === 'opendyslexic')
    saveSettings(settings)
  }, [settings])

  const updateSettings = (patch: Partial<AppSettings>) => setSettings((s) => ({ ...s, ...patch }))

  const setDraftChild = (child: ChildProfile | null) => {
    setDraftChildState(child)
    if (child) saveDraftChild(child)
  }

  const saveScreening = (record: ScreeningRecord) => {
    addRecord(record)
    setHistory(loadHistory())
  }

  const removeScreening = (id: string) => {
    deleteRecord(id)
    setHistory(loadHistory())
  }

  const wipeAllData = () => {
    clearAllData()
    setSettings({ theme: 'cream', font: 'lexend', writingPadConfirmed: null })
    setDraftChildState(null)
    setConsentGiven(false)
    setHistory([])
  }

  const value = useMemo(
    () => ({ settings, updateSettings, draftChild, setDraftChild, consentGiven, setConsentGiven, history, saveScreening, removeScreening, wipeAllData }),
    [settings, draftChild, consentGiven, history],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
