import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { AppSettings, ChildProfile, ScreeningRecord } from '../types'
import { addRecord, clearAllData, deleteRecord, loadDraftChild, loadHistory, loadSettings, saveDraftChild, saveSettings } from '../utils/storage'
import { clearProgress } from '../utils/progress'
import { useAuth } from './AuthContext'
import { deleteCloudRecord, fetchCloudHistory, saveCloudRecord } from '../utils/cloud'

const CONSENT_KEY = 'drs_consent_given_v1'

function loadConsent(): boolean {
  try {
    return sessionStorage.getItem(CONSENT_KEY) === '1'
  } catch {
    return false
  }
}

function persistConsent(value: boolean) {
  try {
    if (value) sessionStorage.setItem(CONSENT_KEY, '1')
    else sessionStorage.removeItem(CONSENT_KEY)
  } catch {
    /* ignore */
  }
}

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

  // Firestore history is only available for real Firebase accounts. The local
  // demo / API providers keep their screening history on this device.
  const cloudUid = user?.provider === 'firebase' ? user.uid : null

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings())
  const [draftChild, setDraftChildState] = useState<ChildProfile | null>(() => loadDraftChild())
  const [consentGiven, setConsentGivenState] = useState<boolean>(() => loadConsent())
  const [history, setHistory] = useState<ScreeningRecord[]>(() => loadHistory())
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme)
    document.body.classList.toggle('font-opendyslexic', settings.font === 'opendyslexic')
    saveSettings(settings)
  }, [settings])

  // When signed in with Firebase, load history from Firestore; otherwise local.
  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!cloudUid) {
        setHistory(loadHistory())
        return
      }
      setHistoryLoading(true)
      try {
        const cloud = await fetchCloudHistory(cloudUid)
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
  }, [cloudUid])

  const updateSettings = (patch: Partial<AppSettings>) => setSettings((s) => ({ ...s, ...patch }))

  const setDraftChild = (child: ChildProfile | null) => {
    setDraftChildState(child)
    if (child) saveDraftChild(child)
  }

  const setConsentGiven = (value: boolean) => {
    setConsentGivenState(value)
    persistConsent(value)
  }

  const saveScreening = (record: ScreeningRecord) => {
    // Always keep a local copy as backup.
    addRecord(record)
    if (cloudUid) {
      setHistory((prev) => [record, ...prev.filter((r) => r.id !== record.id)])
      void saveCloudRecord(cloudUid, record).catch(() => {
        // local copy already saved; ignore transient cloud error
      })
    } else {
      setHistory(loadHistory())
    }
  }

  const removeScreening = (id: string) => {
    deleteRecord(id)
    if (cloudUid) {
      setHistory((prev) => prev.filter((r) => r.id !== id))
      void deleteCloudRecord(cloudUid, id).catch(() => {})
    } else {
      setHistory(loadHistory())
    }
  }

  const wipeAllData = () => {
    clearAllData()
    clearProgress()
    setSettings({ theme: 'cream', font: 'lexend', writingPadConfirmed: null })
    setDraftChildState(null)
    setConsentGivenState(false)
    persistConsent(false)
    setHistory([])
    // cloud records are not bulk-deleted here (requires per-doc deletes); local data is cleared.
  }

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      updateSettings,
      draftChild,
      setDraftChild,
      consentGiven,
      setConsentGiven,
      history,
      historySource: cloudUid ? 'cloud' : 'local',
      historyLoading,
      saveScreening,
      removeScreening,
      wipeAllData,
    }),
    [settings, draftChild, consentGiven, history, historyLoading, cloudUid],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
