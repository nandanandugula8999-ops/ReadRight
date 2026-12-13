/**
 * Best-effort snapshot of an unfinished screening so an automatic sign-out
 * does not throw away the clinician's work.
 *
 * Only lightweight data is stored (images are stripped by the screening pages).
 */

const PROGRESS_KEY = 'drs_screening_progress_v1'

export interface ScreeningProgress<T = unknown> {
  path: string
  search: string
  savedAt: string
  data: T
}

export function saveProgress<T>(path: string, search: string, data: T): void {
  try {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ path, search, savedAt: new Date().toISOString(), data }),
    )
  } catch {
    /* localStorage may be full — resuming is best-effort */
  }
}

export function loadProgress<T = unknown>(): ScreeningProgress<T> | null {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ScreeningProgress<T>
    if (!parsed || typeof parsed !== 'object' || !parsed.path) return null
    return parsed
  } catch {
    return null
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(PROGRESS_KEY)
  } catch {
    /* ignore */
  }
}
