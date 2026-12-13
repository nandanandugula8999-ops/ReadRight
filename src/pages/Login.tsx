import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import FullPageLoader from '../components/FullPageLoader'
import { useAuth } from '../context/AuthContext'
import { DEMO_ACCOUNT, getActiveLockRemaining, useMockAuth } from '../api/auth'
import type { AuthError } from '../api/auth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface LocationState {
  from?: { pathname: string; search?: string } | string
  reason?: 'timeout' | 'manual'
}

interface FieldErrors {
  email?: string
  password?: string
}

function safeDestination(state: unknown): string {
  const from = (state as LocationState | null)?.from
  const path = typeof from === 'string' ? from : from?.pathname ? `${from.pathname}${from.search || ''}` : ''
  if (path.startsWith('/') && !path.startsWith('//')) return path
  return '/'
}

function Spinner() {
  return (
    <span
      className="inline-block w-5 h-5 rounded-full animate-spin"
      style={{ border: '2px solid rgba(255,255,255,0.45)', borderTopColor: '#fff' }}
      aria-hidden="true"
    />
  )
}

export default function Login() {
  const { user, loading, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const state = location.state as LocationState | null
  const destination = safeDestination(state)
  const timedOut = state?.reason === 'timeout'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [lockUntil, setLockUntil] = useState<number | null>(null)
  const [lockSeconds, setLockSeconds] = useState(0)
  const [demoDismissed, setDemoDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('drs_demo_hint_dismissed') === '1'
    } catch {
      return false
    }
  })

  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = 'Sign in · ReadRight'
  }, [])

  // Restore a lock that was triggered before a reload or tab switch.
  useEffect(() => {
    const remaining = getActiveLockRemaining()
    if (remaining > 0) {
      setLockUntil(Date.now() + remaining)
      setLockSeconds(Math.ceil(remaining / 1000))
    }
  }, [])

  useEffect(() => {
    if (!lockUntil) return
    const update = () => {
      const seconds = Math.max(0, Math.ceil((lockUntil - Date.now()) / 1000))
      setLockSeconds(seconds)
      if (seconds <= 0) setLockUntil(null)
    }
    update()
    const id = window.setInterval(update, 250)
    return () => window.clearInterval(id)
  }, [lockUntil])

  if (loading) return <FullPageLoader />

  if (user) return <Navigate to={destination} replace />

  function validate(): FieldErrors {
    const next: FieldErrors = {}
    if (!email.trim()) next.email = 'Please enter your email address.'
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'That email address does not look quite right.'
    if (!password) next.password = 'Please enter your password.'
    return next
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || lockSeconds > 0) return

    const nextErrors = validate()
    setErrors(nextErrors)
    setFormError(null)

    if (nextErrors.email) {
      emailRef.current?.focus()
      return
    }
    if (nextErrors.password) {
      passwordRef.current?.focus()
      return
    }

    setBusy(true)
    try {
      await login(email.trim(), password, remember)
      navigate(destination, { replace: true })
    } catch (error) {
      const err = error as Partial<AuthError> & { message?: string }
      if (err.code === 'LOCKED') {
        const waitMs = err.retryAfterMs && err.retryAfterMs > 0 ? err.retryAfterMs : 30_000
        setLockUntil(Date.now() + waitMs)
        setLockSeconds(Math.ceil(waitMs / 1000))
        setFormError(null)
      } else if (err.code === 'INVALID_CREDENTIALS') {
        setFormError('Email or password is incorrect.')
      } else {
        setFormError(err.message || 'We could not sign you in. Please try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  function useDemoAccount() {
    setEmail(DEMO_ACCOUNT.email)
    setPassword(DEMO_ACCOUNT.password)
    setErrors({})
    setFormError(null)
    emailRef.current?.focus()
  }

  function dismissDemoHint() {
    setDemoDismissed(true)
    try {
      sessionStorage.setItem('drs_demo_hint_dismissed', '1')
    } catch {
      /* ignore */
    }
  }

  const lockedOut = lockSeconds > 0

  return (
    <AuthShell
      badge="Clinician access"
      title="Sign in"
      subtitle="Welcome back. Sign in to continue to your screening workspace."
    >
      {timedOut && (
        <div
          className="mb-5 p-4 rounded-xl text-sm"
          style={{ background: 'var(--accent-soft)', color: '#6a4a00', border: '1px solid #f0d79a' }}
          role="status"
        >
          You were signed out after 20 minutes of inactivity. Any unfinished screening was kept on this device.
        </div>
      )}

      {!timedOut && state?.reason === 'manual' && (
        <div
          className="mb-5 p-4 rounded-xl text-sm"
          style={{ background: 'var(--bg-soft)', color: 'var(--muted)', border: '1px solid var(--border)' }}
          role="status"
        >
          You have signed out.
        </div>
      )}

      {useMockAuth && !demoDismissed && (
        <div
          className="mb-5 p-4 rounded-xl text-sm"
          style={{ background: 'var(--accent-soft)', border: '1px solid #f0d79a', color: '#6a4a00' }}
        >
          <div className="flex items-start justify-between gap-3 mb-2">
            <strong className="text-[0.95rem]">Demo account</strong>
            <button
              type="button"
              className="btn btn-ghost !min-h-[36px] !px-2.5 !py-1 text-xs"
              onClick={dismissDemoHint}
              aria-label="Dismiss demo account hint"
            >
              Dismiss
            </button>
          </div>
          <p className="m-0 mb-3">
            Email: <strong>{DEMO_ACCOUNT.email}</strong>
            <br />
            Password: <strong>{DEMO_ACCOUNT.password}</strong>
          </p>
          <button type="button" className="btn btn-warm !min-h-[44px] text-sm" onClick={useDemoAccount}>
            Fill demo credentials
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label className="label" htmlFor="login-email">
            Email
          </label>
          <input
            ref={emailRef}
            id="login-email"
            className="input"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@clinic.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (errors.email) setErrors((current) => ({ ...current, email: undefined }))
            }}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            autoFocus
            required
          />
          {errors.email && (
            <p id="login-email-error" className="help" style={{ color: 'var(--danger)' }} role="alert">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label className="label" htmlFor="login-password">
              Password
            </label>
            <Link to="/forgot-password" className="text-sm font-semibold no-underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              ref={passwordRef}
              id="login-password"
              className="input pr-[5.5rem]"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (errors.password) setErrors((current) => ({ ...current, password: undefined }))
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              required
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 btn btn-ghost !min-h-[38px] !px-3 !py-1 text-sm"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          {errors.password && (
            <p id="login-password-error" className="help" style={{ color: 'var(--danger)' }} role="alert">
              {errors.password}
            </p>
          )}
        </div>

        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            className="w-5 h-5"
            style={{ accentColor: 'var(--primary)' }}
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          <span className="text-[0.95rem]">Remember me on this device</span>
        </label>

        {lockedOut && (
          <div
            className="p-4 rounded-xl text-sm"
            style={{ background: 'var(--danger-soft)', color: '#7a332b' }}
            role="status"
            aria-live="polite"
          >
            Too many failed attempts. For security, the form is locked. You can try again in{' '}
            <strong>{lockSeconds} second{lockSeconds === 1 ? '' : 's'}</strong>.
          </div>
        )}

        {formError && (
          <div
            className="p-4 rounded-xl text-sm"
            style={{ background: 'var(--danger-soft)', color: '#7a332b' }}
            role="alert"
          >
            {formError}
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary w-full"
          disabled={busy || lockedOut}
          aria-busy={busy}
        >
          {busy ? (
            <>
              <Spinner /> Signing in…
            </>
          ) : lockedOut ? (
            `Try again in ${lockSeconds}s`
          ) : (
            'Sign in'
          )}
        </button>
      </form>

      <p className="mt-6 mb-0 text-center text-[0.95rem]" style={{ color: 'var(--muted)' }}>
        New to ReadRight?{' '}
        <Link to="/signup" className="font-semibold no-underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}
