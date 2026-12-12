import type { AppSettings, ChildProfile, ScreeningRecord } from '../types';

const KEYS = {
  settings: 'drs_settings',
  history: 'drs_history',
  draftChild: 'drs_draft_child',
} as const;

const defaultSettings: AppSettings = {
  theme: 'cream',
  font: 'lexend',
  writingPadConfirmed: null,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(s: AppSettings) {
  localStorage.setItem(KEYS.settings, JSON.stringify(s));
}

export function loadHistory(): ScreeningRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ScreeningRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(records: ScreeningRecord[]) {
  localStorage.setItem(KEYS.history, JSON.stringify(records));
}

export function addRecord(record: ScreeningRecord) {
  const all = loadHistory();
  all.unshift(record);
  saveHistory(all);
}

export function deleteRecord(id: string) {
  saveHistory(loadHistory().filter((r) => r.id !== id));
}

export function clearAllData() {
  localStorage.removeItem(KEYS.history);
  localStorage.removeItem(KEYS.draftChild);
  // keep settings? spec says "Delete all data" button in settings - clear everything.
  localStorage.removeItem(KEYS.settings);
}

export function saveDraftChild(child: ChildProfile) {
  localStorage.setItem(KEYS.draftChild, JSON.stringify(child));
}

export function loadDraftChild(): ChildProfile | null {
  try {
    const raw = localStorage.getItem(KEYS.draftChild);
    return raw ? (JSON.parse(raw) as ChildProfile) : null;
  } catch {
    return null;
  }
}

export function clearDraftChild() {
  localStorage.removeItem(KEYS.draftChild);
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}
