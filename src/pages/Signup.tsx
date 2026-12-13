import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import FullPageLoader from '../components/FullPageLoader'
import { useAuth } from '../context/AuthContext'
import type { AuthError } from '../api/auth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const PROFESSIONS = [
  'Psychologist',
  'Paediatrician',
  'Special educator',
  'Speech and language therapist',
  'Occupational therapist',
  'Other',
] as const

interface FormState {
  fullName: string
  email: string
  clinic: string
  profession: string
  password: string
  confirmPassword: string
  acceptedTerms: boolean
}

interface FieldErrors {
  fullName?: string
  email?: string
  clinic?: string
  profession?: string
  password?: string
  confirmPassword?: string
  acceptedTerms?: string
}

type Strength = 0 | 1 | 2 | 3

function passwordScore(password: string): Strength {
  if (!password) return 0
  let score = 0
  if (password.length >= 8) score += 1
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1
  if (password.length >= 12) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1
  return Math.min(score, 3) as Strength
}

function strengthLabel(score: Strength, password: string): string {
  if (!password) return ''
  if (password.length < 8) return 'Too short — use at least 8 characters'
  if (score <= 1) return 'Weak — add numbers or more characters'
  if (score === 2) return 'Good'
  return 'Strong'
}

function strengthColor(score: Strength): string {
  if (score <= 1) return 'var(--danger)'
  if (score === 2) return 'var(--accent)'
  return 'var(--ok)'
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

export default function Signup() {
  const { user, loading, signup } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState<FormState>({
    fullName: '',
    email: '',
    clinic: '',
    profession: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const clinicRef = useRef<HTMLInputElement>(null)
  const professionRef = useRef<HTMLSelectElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = 'Create account · ReadRight'
  }, [])

  if (loading) return <FullPageLoader />
  if (user) return <Navigate to="/" replace />

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {}
    if (!form.fullName.trim()) next.fullName = 'Please enter your full name.'
    if (!form.email.trim()) next.email = 'Please enter your email address.'
    else if (!EMAIL_PATTERN.test(form.email.trim())) next.email = 'That email address does not look quite right.'
    if (!form.clinic.trim()) next.clinic = 'Please enter your clinic or organisation.'
    if (!form.profession) next.profession = 'Please choose your profession.'
    if (!form.password) next.password = 'Please create a password.'
    else if (form.password.length < 8) next.password = 'Use at least 8 characters.'
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      next.password = 'Include at least one letter and one number.'
    }
    if (!form.confirmPassword) next.confirmPassword = 'Please confirm your password.'
    else if (form.confirmPassword !== form.password) next.confirmPassword = 'The passwords do not match.'
    if (!form.acceptedTerms) next.acceptedTerms = 'Please agree to the Terms and Privacy Policy to continue.'
    return next
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return

    const nextErrors = validate()
    setErrors(nextErrors)
    setFormError(null)

    const focusOrder: Array<[keyof FieldErrors, React.RefObject<HTMLElement>]> = [
      ['fullName', nameRef],
      ['email', emailRef],
      ['clinic', clinicRef],
      ['profession', professionRef],
      ['password', passwordRef],
      ['confirmPassword', confirmRef],
    ]
    for (const [field, ref] of focusOrder) {
      if (nextErrors[field]) {
        ref.current?.focus()
        return
      }
    }
    if (nextErrors.acceptedTerms) return

    setBusy(true)
    try {
      await signup({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        clinic: form.clinic.trim(),
        profession: form.profession,
        password: form.password,
      })
      navigate('/', { replace: true })
    } catch (error) {
      const err = error as Partial<AuthError> & { message?: string }
      if (err.field && err.field in form) {
        setErrors((current) => ({ ...current, [err.field as keyof FieldErrors]: err.message }))
      } else if (err.code === 'EMAIL_IN_USE') {
        setErrors((current) => ({ ...current, email: err.message }))
        emailRef.current?.focus()
      } else if (err.code === 'WEAK_PASSWORD') {
        setErrors((current) => ({ ...current, password: err.message }))
        passwordRef.current?.focus()
      } else {
        setFormError(err.message || 'We could not create your account. Please try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  const score = passwordScore(form.password)

  return (
    <AuthShell
      badge="New account"
      title="Create your account"
      subtitle="A few details so your screening records stay with the right clinic."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label className="label" htmlFor="signup-name">
            Full name
          </label>
          <input
            ref={nameRef}
            id="signup-name"
            className="input"
            autoComplete="name"
            placeholder="Dr. Alex Morgan"
            value={form.fullName}
            onChange={(event) => update('fullName', event.target.value)}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? 'signup-name-error' : undefined}
            autoFocus
            required
          />
          {errors.fullName && (
            <p id="signup-name-error" className="help" style={{ color: 'var(--danger)' }} role="alert">
              {errors.fullName}
            </p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="signup-email">
            Email
          </label>
          <input
            ref={emailRef}
            id="signup-email"
            className="input"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@clinic.com"
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'signup-email-error' : undefined}
            required
          />
          {errors.email && (
            <p id="signup-email-error" className="help" style={{ color: 'var(--danger)' }} role="alert">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="signup-clinic">
            Clinic or organisation
          </label>
          <input
            ref={clinicRef}
            id="signup-clinic"
            className="input"
            autoComplete="organization"
            placeholder="Sunrise Child Development Centre"
            value={form.clinic}
            onChange={(event) => update('clinic', event.target.value)}
            aria-invalid={Boolean(errors.clinic)}
            aria-describedby={errors.clinic ? 'signup-clinic-error' : undefined}
            required
          />
          {errors.clinic && (
            <p id="signup-clinic-error" className="help" style={{ color: 'var(--danger)' }} role="alert">
              {errors.clinic}
            </p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="signup-profession">
            Profession
          </label>
          <select
            ref={professionRef}
            id="signup-profession"
            className="select"
            value={form.profession}
            onChange={(event) => update('profession', event.target.value)}
            aria-invalid={Boolean(errors.profession)}
            aria-describedby={errors.profession ? 'signup-profession-error' : undefined}
            required
          >
            <option value="">Choose your profession…</option>
            {PROFESSIONS.map((profession) => (
              <option key={profession} value={profession}>
                {profession}
              </option>
            ))}
          </select>
          {errors.profession && (
            <p id="signup-profession-error" className="help" style={{ color: 'var(--danger)' }} role="alert">
              {errors.profession}
            </p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="signup-password">
            Password
          </label>
          <div className="relative">
            <input
              ref={passwordRef}
              id="signup-password"
              className="input pr-[5.5rem]"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby="signup-password-help"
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

          <div className="flex gap-1.5 mt-2" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                className="h-1.5 rounded-full flex-1 transition-colors"
                style={{
                  background:
                    form.password && index < Math.max(1, score)
                      ? strengthColor(score)
                      : 'var(--border)',
                }}
              />
            ))}
          </div>
          <p id="signup-password-help" className="help" aria-live="polite">
            {form.password ? (
              <span style={{ color: strengthColor(score), fontWeight: 600 }}>
                {strengthLabel(score, form.password)}
              </span>
            ) : (
              'Use at least 8 characters with a mix of letters and numbers.'
            )}
          </p>
          {errors.password && (
            <p className="help" style={{ color: 'var(--danger)' }} role="alert">
              {errors.password}
            </p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="signup-confirm">
            Confirm password
          </label>
          <input
            ref={confirmRef}
            id="signup-confirm"
            className="input"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={form.confirmPassword}
            onChange={(event) => update('confirmPassword', event.target.value)}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? 'signup-confirm-error' : undefined}
            required
          />
          {errors.confirmPassword && (
            <p id="signup-confirm-error" className="help" style={{ color: 'var(--danger)' }} role="alert">
              {errors.confirmPassword}
            </p>
          )}
        </div>

        <div>
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              className="w-5 h-5 mt-0.5"
              style={{ accentColor: 'var(--primary)' }}
              checked={form.acceptedTerms}
              onChange={(event) => update('acceptedTerms', event.target.checked)}
              aria-invalid={Boolean(errors.acceptedTerms)}
              aria-describedby={errors.acceptedTerms ? 'signup-terms-error' : undefined}
            />
            <span className="text-[0.95rem]">
              I agree to the{' '}
              <Link to="/terms" className="font-semibold no-underline">
                Terms
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="font-semibold no-underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.acceptedTerms && (
            <p id="signup-terms-error" className="help" style={{ color: 'var(--danger)' }} role="alert">
              {errors.acceptedTerms}
            </p>
          )}
        </div>

        {formError && (
          <div className="p-4 rounded-xl text-sm" style={{ background: 'var(--danger-soft)', color: '#7a332b' }} role="alert">
            {formError}
          </div>
        )}

        <button type="submit" className="btn btn-primary w-full" disabled={busy} aria-busy={busy}>
          {busy ? (
            <>
              <Spinner /> Creating account…
            </>
          ) : (
            'Create account'
          )}
        </button>
      </form>

      <p className="mt-6 mb-0 text-center text-[0.95rem]" style={{ color: 'var(--muted)' }}>
        Already have an account?{' '}
        <Link to="/login" className="font-semibold no-underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
