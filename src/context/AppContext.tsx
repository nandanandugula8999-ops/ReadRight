import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { AppSettings, ChildProfile, ScreeningRecord } from '../types'
import { addRecord, clearAllData, deleteRecord, loadDraftChild, loadHistory, loadSettings, saveDraftChild, saveSettings } from '../utils/storage'
import { useAuth } from './AuthContext'
import { deleteCloudRecord, fetchCloudHistory, saveCloudRecord } from '../utils/cloud'

interface AppContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  draftChild: ChildProfile | null;
  setDraftChild: (child: ChildProfile | null) => void;
  consentGiven: boolean;
  setConsentGiven: (v: boolean) => void;
  history: ScreeningRecord[];
  historySource: 'local' | 'cloud';
  historyLoading: boolean;
  saveScreening: (record: ScreeningRecord) => void;
  removeScreening: (id: string) => void;
  wipeAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings())
  const [draftChild, setDraftChildState] = useState<ChildProfile | null>(() => loadDraftChild())
  const [consentGiven, setConsentGiven] = useState(false)
  const [history, setHistory] = useState<ScreeningRecord[]>(() => loadHistory())
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme)
    document.body.classList.toggle('font-opendyslexic', settings.font === 'opendyslexic')
    saveSettings(settings)
  }, [settings])

  // When signed in, load history from Firestore; otherwise use local.
  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!user) {
        setHistory(loadHistory())
        return
      }
      setHistoryLoading(true)
      try {
        const cloud = await fetchCloudHistory(user.uid)
        if (!cancelled) setHistory(cloud)
      } catch {
        // fallback to local if cloud unavailable
        if (!cancelled) setHistory(loadHistory())
      } finally {
        if (!cancelled) setHistoryLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [user])

  const updateSettings = (patch: Partial<AppSettings>) => setSettings((s) => ({ ...s, ...patch }))

  const setDraftChild = (child: ChildProfile | null) => {
    setDraftChildState(child)
    if (child) saveDraftChild(child)
  }

  const saveScreening = (record: ScreeningRecord) => {
    // Always keep a local copy as backup.
    addRecord(record)
    if (user) {
      setHistory((prev) => [record, ...prev.filter((r) => r.id !== record.id)])
      void saveCloudRecord(user.uid, record).catch(() => {
        // local copy already saved; ignore transient cloud error
      })
    } else {
      setHistory(loadHistory())
    }
  }

  const removeScreening = (id: string) => {
    deleteRecord(id)
    if (user) {
      setHistory((prev) => prev.filter((r) => r.id !== id))
      void deleteCloudRecord(user.uid, id).catch(() => {})
    } else {
      setHistory(loadHistory())
    }
  }

  const wipeAllData = () => {
    clearAllData()
    setSettings({ theme: 'cream', font: 'lexend', writingPadConfirmed: null })
    setDraftChildState(null)
    setConsentGiven(false)
    setHistory([])
    // cloud records are not bulk-deleted here (requires per-doc deletes); local data is cleared.
  }

  const value = useMemo<AppContextValue>(
    () => ({ settings, updateSettings, draftChild, setDraftChild, consentGiven, setConsentGiven, history, historySource: user ? 'cloud' : 'local', historyLoading, saveScreening, removeScreening, wipeAllData }),
    [settings, draftChild, consentGiven, history, historyLoading, user],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
