/**
 * Small local audit trail for authentication events.
 * Demo-only: a production clinical system must keep this server-side.
 */

const AUDIT_KEY = 'drs_audit_log_v1'
const MAX_ENTRIES = 200

export type AuditEvent =
  | 'login'
  | 'failed_login'
  | 'logout'
  | 'auto_logout'
  | 'signup'
  | 'password_reset'

export interface AuditEntry {
  id: string
  event: AuditEvent
  email: string
  at: string
  detail?: string
}

function makeId(): string {
  return `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function logAudit(event: AuditEvent, email: string, detail?: string): void {
  try {
    const entry: AuditEntry = {
      id: makeId(),
      event,
      email: String(email || '').trim().toLowerCase(),
      at: new Date().toISOString(),
      ...(detail ? { detail } : {}),
    }
    const existing = loadAudit()
    const next = [entry, ...existing].slice(0, MAX_ENTRIES)
    localStorage.setItem(AUDIT_KEY, JSON.stringify(next))
  } catch {
    /* audit logging must never break the sign-in flow */
  }
}

export function loadAudit(): AuditEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as AuditEntry[]
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ENTRIES) : []
  } catch {
    return []
  }
}

export function clearAudit(): void {
  try {
    localStorage.removeItem(AUDIT_KEY)
  } catch {
    /* ignore */
  }
}

export function auditLabel(event: AuditEvent): string {
  switch (event) {
    case 'login':
      return 'Signed in'
    case 'failed_login':
      return 'Failed sign-in attempt'
    case 'logout':
      return 'Signed out'
    case 'auto_logout':
      return 'Signed out after inactivity'
    case 'signup':
      return 'Account created'
    case 'password_reset':
      return 'Password reset requested'
    default:
      return 'Account activity'
  }
}
