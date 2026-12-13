import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import * as authApi from '../api/auth'
import type { AuthError, AuthUser, SignupData } from '../api/auth'
import { logAudit } from '../utils/audit'

const IDLE_LIMIT_MS = 20 * 60 * 1000 // sign out after 20 minutes of inactivity
const WARNING_MS = 60 * 1000 // show the warning 60 seconds before
const ACTIVITY_EVENTS = [
  'mousemove',
  'mousedown',
  'keydown',
  'touchstart',
  'touchmove',
  'pointerdown',
  'pointermove',
  'wheel',
  'scroll',
] as const

export type LogoutReason = 'manual' | 'auto'

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  configured: boolean
  authMode: string
  login: (email: string, password: string, remember: boolean) => Promise<AuthUser>
  signup: (data: SignupData) => Promise<AuthUser>
  logout: (reason?: LogoutReason) => Promise<void>
  requestPasswordReset: (email: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [warning, setWarning] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(WARNING_MS / 1000))

  const navigate = useNavigate()
  const location = useLocation()

  const userRef = useRef<AuthUser | null>(null)
  const locationRef = useRef(location)
  const lastActivityRef = useRef(Date.now())
  const warningRef = useRef(false)
  const loggingOutRef = useRef(false)

  userRef.current = user
  locationRef.current = location

  /* ------------------------------------------------------------------ */
  /* initial session check                                              */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    let cancelled = false
    const unsubscribe = authApi.onAuthChange((nextUser) => {
      if (cancelled) return
      setUser(nextUser)
      setLoading(false)
      if (nextUser) lastActivityRef.current = Date.now()
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  const finishLogout = useCallback(
    async (reason: LogoutReason) => {
      if (loggingOutRef.current) return
      loggingOutRef.current = true

      const currentUser = userRef.current
      if (currentUser) {
        logAudit(reason === 'auto' ? 'auto_logout' : 'logout', currentUser.email)
      }

      const from = {
        pathname: locationRef.current.pathname,
        search: locationRef.current.search,
      }

      setWarning(false)
      warningRef.current = false

      try {
        await authApi.logout()
      } catch {
        /* still clear the local session below */
      } finally {
        setUser(null)
        loggingOutRef.current = false
      }

      navigate('/login', {
        replace: true,
        state: reason === 'auto' ? { reason: 'timeout', from } : { reason: 'manual' },
      })
    },
    [navigate],
  )

  const logout = useCallback(
    async (reason: LogoutReason = 'manual') => {
      await finishLogout(reason)
    },
    [finishLogout],
  )

  /* ------------------------------------------------------------------ */
  /* activity tracking (drawing with a pointer counts as activity)      */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    if (!user) return
    lastActivityRef.current = Date.now()
    let lastRecorded = 0

    const onActivity = () => {
      const now = Date.now()
      if (now - lastRecorded < 800) return
      lastRecorded = now
      lastActivityRef.current = now
      if (warningRef.current) {
        warningRef.current = false
        setWarning(false)
      }
    }

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, onActivity, { capture: true, passive: true })
    }
    return () => {
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, onActivity, { capture: true })
      }
    }
  }, [user])

  /* ------------------------------------------------------------------ */
  /* inactivity timer                                                   */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    if (!user) {
      setWarning(false)
      warningRef.current = false
      return
    }

    const tick = () => {
      if (loggingOutRef.current) return
      const idleFor = Date.now() - lastActivityRef.current
      const remaining = IDLE_LIMIT_MS - idleFor

      if (remaining <= 0) {
        setWarning(false)
        warningRef.current = false
        void finishLogout('auto')
        return
      }

      if (remaining <= WARNING_MS) {
        warningRef.current = true
        setWarning(true)
        setSecondsLeft(Math.max(1, Math.ceil(remaining / 1000)))
      }
    }

    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [user, finishLogout])

  const staySignedIn = useCallback(() => {
    lastActivityRef.current = Date.now()
    warningRef.current = false
    setWarning(false)
    setSecondsLeft(Math.ceil(WARNING_MS / 1000))
  }, [])

  /* ------------------------------------------------------------------ */
  /* auth actions                                                       */
  /* ------------------------------------------------------------------ */
  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    try {
      const nextUser = await authApi.login(email, password, remember)
      logAudit('login', nextUser.email)
      lastActivityRef.current = Date.now()
      setUser(nextUser)
      return nextUser
    } catch (error) {
      const code = (error as Partial<AuthError>)?.code
      logAudit(
        'failed_login',
        email,
        code === 'LOCKED' ? 'Too many attempts — form temporarily locked' : 'Invalid credentials',
      )
      throw error
    }
  }, [])

  const signup = useCallback(async (data: SignupData) => {
    const nextUser = await authApi.signup(data)
    logAudit('signup', nextUser.email, `${nextUser.clinic} · ${nextUser.profession}`)
    lastActivityRef.current = Date.now()
    setUser(nextUser)
    return nextUser
  }, [])

  const requestPasswordReset = useCallback(async (email: string) => {
    await authApi.requestPasswordReset(email)
    logAudit('password_reset', email)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      configured: authApi.authMode !== 'unconfigured',
      authMode: authApi.authMode,
      login,
      signup,
      logout,
      requestPasswordReset,
    }),
    [user, loading, login, signup, logout, requestPasswordReset],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
      {warning && user && (
        <SessionWarning
          secondsLeft={secondsLeft}
          onStay={staySignedIn}
          onLogout={() => {
            void finishLogout('manual')
          }}
        />
      )}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

function SessionWarning({
  secondsLeft,
  onStay,
  onLogout,
}: {
  secondsLeft: number
  onStay: () => void
  onLogout: () => void
}) {
  const stayRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    stayRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onStay()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onStay])

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="session-warning-title">
      <div className="absolute inset-0" style={{ background: 'rgba(20, 26, 26, 0.45)' }} aria-hidden="true" />
      <div className="relative card w-full max-w-md p-6 md:p-7">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'var(--accent-soft)', color: '#7a4f00' }} aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </div>
        <h2 id="session-warning-title" className="text-xl font-bold mt-0 mb-2">
          Still there?
        </h2>
        <p className="mt-0 mb-4" style={{ color: 'var(--muted)' }}>
          For privacy, you will be signed out in{' '}
          <strong style={{ color: 'var(--text)' }} aria-live="polite">
            {secondsLeft} second{secondsLeft === 1 ? '' : 's'}
          </strong>
          . Any unfinished screening will be kept on this device.
        </p>
        <div className="flex gap-3 flex-wrap">
          <button ref={stayRef} type="button" className="btn btn-primary flex-1" onClick={onStay}>
            Stay signed in
          </button>
          <button type="button" className="btn btn-ghost" onClick={onLogout}>
            Log out
          </button>
        </div>
      </div>
    </div>
  )
}
