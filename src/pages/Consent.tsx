import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { clearProgress } from '../utils/progress'
import Disclaimer from '../components/Disclaimer'

export default function Consent() {
  const { draftChild, setConsentGiven } = useApp()
  const { user } = useAuth()
  const [params] = useSearchParams()
  const mode = params.get('mode') === 'upload' ? 'upload' : 'whiteboard'
  const letters = params.get('letters') || ''
  const navigate = useNavigate()
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')

  if (!draftChild) {
    return (
      <div className="container-page py-14 max-w-2xl mx-auto">
        <div className="card p-8 text-center">
          <h1 className="text-2xl font-bold mb-3">Let's start with the child's details</h1>
          <p style={{ color: 'var(--muted)' }}>We need a name and age before we begin.</p>
          <button className="btn btn-primary mt-4" onClick={() => navigate(`/details?mode=${mode}`)}>Go to details</button>
        </div>
      </div>
    )
  }

  function proceed() {
    if (!agreed) { setError('Please confirm the checkbox to continue.'); return }
    // A fresh screening should not resume an older unfinished one.
    clearProgress()
    setConsentGiven(true)
    if (mode === 'whiteboard') navigate(`/screen/whiteboard?letters=${encodeURIComponent(letters)}`)
    else navigate('/screen/upload')
  }

  return (
    <div className="container-page py-10 md:py-14">
      <div className="max-w-3xl mx-auto">
        <span className="pill mb-4">Step 2 of 3</span>
        <h1 className="section-title mt-4 mb-3">Before we begin</h1>
        <p className="section-lead mb-8">A quick check to make sure everything is okay.</p>

        <div className="card p-6 md:p-8 space-y-6">
          <div className="p-5 rounded-xl" style={{ background: 'var(--bg-soft)' }}>
            <h2 className="text-lg font-bold mt-0 mb-2">Screening for</h2>
            <p className="m-0" style={{ color: 'var(--muted)' }}>
              <strong style={{ color: 'var(--text)' }}>{draftChild.name}</strong>, age {draftChild.age}
              {draftChild.grade ? `, ${draftChild.grade}` : ''} · run by {draftChild.conductedBy}
            </p>
            <button className="btn btn-ghost !min-h-[44px] mt-3 !px-4" onClick={() => navigate(`/details?mode=${mode}`)}>Edit details</button>
          </div>

          <Disclaimer />

          <div className="space-y-4">
            <h2 className="text-lg font-bold m-0">Privacy note</h2>
            <ul className="m-0 pl-5 space-y-2" style={{ color: 'var(--muted)' }}>
              <li>The child's name is <strong style={{ color: 'var(--text)' }}>not sent</strong> to the analysis service. Only the handwriting image and the target letter are sent.</li>
              <li>
                Screening history is saved {user?.provider === 'firebase' ? 'to your signed-in account' : 'on this device (in your browser)'}.
                {' '}A local backup is kept so an automatic sign-out does not lose your place.
              </li>
              <li>You can delete all saved data any time from Settings.</li>
            </ul>
          </div>

          <div className="pt-2">
            <label className="flex gap-4 items-start p-4 rounded-xl border-2 cursor-pointer" style={{ borderColor: agreed ? 'var(--primary)' : 'var(--border)', background: agreed ? 'var(--primary-soft)' : 'var(--surface)' }}>
              <input type="checkbox" className="mt-1 w-5 h-5" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setError('') }} aria-describedby={error ? 'consent-err' : undefined} />
              <span className="text-[1rem]">
                I confirm I have permission to screen this child, and I understand this is a screening aid (not a medical diagnosis) and that the data is used only for this screening.
              </span>
            </label>
            {error && <p id="consent-err" className="help" style={{ color: '#b04a3e' }} role="alert">{error}</p>}
          </div>

          <div className="flex items-center justify-between gap-4 flex-wrap pt-2">
            <button type="button" className="btn btn-ghost" onClick={() => navigate(`/details?mode=${mode}`)}>Back</button>
            <button type="button" className="btn btn-primary" onClick={proceed}>I agree, start screening</button>
          </div>
        </div>
      </div>
    </div>
  )
}
