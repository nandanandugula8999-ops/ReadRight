export type AuthProviderName = 'mock' | 'firebase' | 'api'

export interface AuthUser {
  uid: string
  email: string
  displayName: string
  clinic: string
  profession: string
  provider: AuthProviderName
  createdAt?: string
}

export interface SignupData {
  fullName: string
  email: string
  clinic: string
  profession: string
  password: string
}

export type AuthErrorCode =
  | 'INVALID_INPUT'
  | 'WEAK_PASSWORD'
  | 'EMAIL_IN_USE'
  | 'INVALID_CREDENTIALS'
  | 'LOCKED'
  | 'NOT_CONFIGURED'
  | 'NETWORK'
  | 'UNKNOWN'

export class AuthError extends Error {
  constructor(message: string, code: AuthErrorCode, meta?: Record<string, unknown>)
  code: AuthErrorCode
  field?: string
  attemptsLeft?: number
  retryAfterMs?: number
}

export const useMockAuth: boolean

export const authMode: 'mock' | 'firebase' | 'api' | 'unconfigured'

export const DEMO_ACCOUNT: {
  email: string
  password: string
  fullName: string
  clinic: string
  profession: string
}

export function signup(data: SignupData): Promise<AuthUser>
export function login(email: string, password: string, remember?: boolean): Promise<AuthUser>
export function logout(): Promise<void>
export function getCurrentUser(): Promise<AuthUser | null>
export function requestPasswordReset(email: string): Promise<void>
export function onAuthChange(callback: (user: AuthUser | null) => void): () => void
export function getLockRemaining(email: string): number
export function getActiveLockRemaining(): number
