import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import FullPageLoader from '../components/FullPageLoader'
import { useAuth } from '../context/AuthContext'
import { useMockAuth } from '../api/auth'
import type { AuthError } from '../api/auth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPassword() {
  const { user, loading, requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = 'Reset password · ReadRight'
  }, [])

  if (loading) return <FullPageLoader />
  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const trimmed = email.trim()
    if (!trimmed) {
      setError('Please enter your email address.')
      emailRef.current?.focus()
      return
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError('That email address does not look quite right.')
      emailRef.current?.focus()
      return
    }

    setBusy(true)
    setError(null)
    try {
      await requestPasswordReset(trimmed)
      setSent(true)
    } catch (err) {
      const authError = err as Partial<AuthError> & { message?: string }
      setError(authError.message || 'We could not send the reset link. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      badge="Account recovery"
      title={sent ? 'Check your inbox' : 'Forgot your password?'}
      subtitle={
        sent
          ? 'If an account exists for that email, a secure reset link is on its way.'
          : 'Enter the email you use for ReadRight and we will send a reset link.'
      }
    >
      {sent ? (
        <div>
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
            style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }}
            aria-hidden="true"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M4 7.5l8 5 8-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="3.5" y="5" width="17" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </div>

          <p className="mt-0 mb-3">
            We sent a reset link to <strong>{email.trim()}</strong>. The link expires shortly, so use it soon.
          </p>

          {useMockAuth && (
            <div
              className="mb-5 p-4 rounded-xl text-sm"
              style={{ background: 'var(--accent-soft)', border: '1px solid #f0d79a', color: '#6a4a00' }}
              role="status"
            >
              Demo mode does not send real email. In a production deployment this step would deliver a secure,
              single-use reset link.
            </div>
          )}

          <div className="flex gap-3 flex-wrap">
            <Link to="/login" className="btn btn-primary">
              Back to sign in
            </Link>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setSent(false)
                setError(null)
              }}
            >
              Use a different email
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label className="label" htmlFor="reset-email">
              Email
            </label>
            <input
              ref={emailRef}
              id="reset-email"
              className="input"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@clinic.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setError(null)
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'reset-email-error' : undefined}
              autoFocus
              required
            />
            {error && (
              <p id="reset-email-error" className="help" style={{ color: 'var(--danger)' }} role="alert">
                {error}
              </p>
            )}
          </div>

          <button type="submit" className="btn btn-primary w-full" disabled={busy} aria-busy={busy}>
            {busy ? 'Sending reset link…' : 'Send reset link'}
          </button>

          <p className="m-0 text-center text-[0.95rem]" style={{ color: 'var(--muted)' }}>
            Remembered it?{' '}
            <Link to="/login" className="font-semibold no-underline">
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  )
}
