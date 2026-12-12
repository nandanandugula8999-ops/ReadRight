import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { user, configured, signIn, signUp } = useAuth()
  const nav = useNavigate()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (mode === 'signup') await signUp(name, email, password)
      else await signIn(email, password)
      nav('/')
    } catch (err: any) {
      const msg = typeof err?.message === 'string' ? err.message : 'Something went wrong. Please try again.'
      // friendly messages for common Firebase auth errors
      const friendly = msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password') || msg.includes('auth/user-not-found')
        ? 'Incorrect email or password.'
        : msg.includes('auth/email-already-in-use') ? 'This email already has an account. Try signing in.'
        : msg.includes('auth/weak-password') ? 'Password should be at least 6 characters.'
        : msg.includes('auth/invalid-email') ? 'Please enter a valid email address.'
        : msg
      setError(friendly)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container-page py-12">
      <div className="max-w-[520px] mx-auto card p-8">
        <p className="text-sm font-bold tracking-wide uppercase mb-2" style={{ color: 'var(--primary-strong)' }}>Account</p>
        <h1 className="mb-2">{mode === 'signup' ? 'Create an account' : 'Sign in'}</h1>
        <p className="mt-0 mb-6" style={{ color: 'var(--muted)' }}>
          {mode === 'signup' ? 'Save your screening history securely to your account.' : 'Welcome back. Sign in to see your saved screenings.'}
        </p>

        {!configured && (
          <div className="mb-5 p-4 rounded-xl text-sm" style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' }}>
            Firebase is not configured yet. Add your Firebase keys to <code>.env</code> (see <code>.env.example</code>) and restart the app.
          </div>
        )}

        <div className="flex gap-2 mb-6">
          <button type="button" className={`btn ${mode === 'signin' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMode('signin')}>Sign in</button>
          <button type="button" className={`btn ${mode === 'signup' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMode('signup')}>Create account</button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="label" htmlFor="name">Name (optional)</label>
              <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Your name" />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={6} placeholder="At least 6 characters" />
          </div>

          {error && <p className="text-sm m-0" style={{ color: '#b91c1c' }} role="alert">{error}</p>}

          <button type="submit" className="btn btn-primary w-full" disabled={busy || !configured}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 mb-0 text-sm" style={{ color: 'var(--muted)' }}>
          Your screening data is stored in your account (Firebase). This is a screening aid, not a medical diagnosis.
        </p>
      </div>
    </div>
  )
}
