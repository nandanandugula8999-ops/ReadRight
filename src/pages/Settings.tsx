import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { auditLabel, loadAudit } from '../utils/audit'

export default function Settings() {
  const { settings, updateSettings, wipeAllData, history, historySource } = useApp()
  const { user, logout } = useAuth()
  const [cleared, setCleared] = useState(false)
  const recentActivity = useMemo(() => loadAudit().slice(0, 8), [])

  function handleClear() {
    if (!confirm('Delete all saved screening history and settings from this device? This cannot be undone.')) return
    wipeAllData()
    setCleared(true)
    setTimeout(() => setCleared(false), 3000)
  }

  return (
    <div className="container-page py-10 md:py-14">
      <div className="max-w-3xl mx-auto">
        <span className="pill mb-4">Settings</span>
        <h1 className="section-title mt-4 mb-3">Settings &amp; privacy</h1>
        <p className="section-lead mb-8">Make the app comfortable to read and manage your data.</p>

        <div className="space-y-6">
          <section className="card p-6 md:p-8">
            <h2 className="text-xl font-bold mt-0 mb-4">Appearance</h2>
            <div className="grid sm:grid-cols-2 gap-5">
              <div>
                <label className="label" htmlFor="font-select">Reading font</label>
                <select id="font-select" className="select" value={settings.font} onChange={(e) => updateSettings({ font: e.target.value as any })}>
                  <option value="lexend">Lexend (recommended)</option>
                  <option value="opendyslexic">OpenDyslexic</option>
                </select>
                <p className="help">Both fonts are designed to be easy to read. Pick the one that feels best.</p>
              </div>
              <div>
                <label className="label" htmlFor="theme-select-2">Colour theme</label>
                <select id="theme-select-2" className="select" value={settings.theme} onChange={(e) => updateSettings({ theme: e.target.value as any })}>
                  <option value="cream">Soft cream</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
                <p className="help">Soft cream reduces glare and can feel calmer for reading.</p>
              </div>
            </div>
          </section>

          <section className="card p-6 md:p-8">
            <h2 className="text-xl font-bold mt-0 mb-4">Account &amp; security</h2>
            {user ? (
              <>
                <dl className="grid sm:grid-cols-2 gap-4 m-0 mb-5">
                  <div>
                    <dt className="text-xs uppercase tracking-wide font-semibold" style={{ color: 'var(--muted)' }}>Signed in as</dt>
                    <dd className="m-0 mt-1 font-semibold">{user.displayName || 'Clinician'}</dd>
                    <dd className="m-0 text-sm" style={{ color: 'var(--muted)' }}>{user.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide font-semibold" style={{ color: 'var(--muted)' }}>Clinic</dt>
                    <dd className="m-0 mt-1">{user.clinic || 'Not provided'}</dd>
                    {user.profession && <dd className="m-0 text-sm" style={{ color: 'var(--muted)' }}>{user.profession}</dd>}
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide font-semibold" style={{ color: 'var(--muted)' }}>Account type</dt>
                    <dd className="m-0 mt-1">
                      {user.provider === 'mock'
                        ? 'Demo account (stored in this browser)'
                        : user.provider === 'firebase'
                          ? 'Cloud account (Firebase)'
                          : 'Clinic account (API)'}
                    </dd>
                  </div>
                </dl>

                <div className="flex gap-3 flex-wrap mb-6">
                  <button type="button" className="btn btn-secondary" onClick={() => { void logout('manual') }}>
                    Log out
                  </button>
                </div>

                <h3 className="text-base font-bold mt-0 mb-2">Recent account activity</h3>
                {recentActivity.length === 0 ? (
                  <p className="m-0" style={{ color: 'var(--muted)' }}>No account activity recorded yet.</p>
                ) : (
                  <ul className="list-none p-0 m-0 space-y-2">
                    {recentActivity.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-start justify-between gap-3 text-sm p-3 rounded-xl flex-wrap"
                        style={{ background: 'var(--bg-soft)' }}
                      >
                        <span>
                          <span className="font-semibold">{auditLabel(entry.event)}</span>
                          <span className="block" style={{ color: 'var(--muted)' }}>
                            {entry.email}{entry.detail ? ` · ${entry.detail}` : ''}
                          </span>
                        </span>
                        <time dateTime={entry.at} className="shrink-0" style={{ color: 'var(--muted)' }}>
                          {new Date(entry.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                        </time>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="help mt-4 mb-0">In this demo the audit trail is kept in this browser. A production system should keep it on the server.</p>
              </>
            ) : (
              <p className="m-0" style={{ color: 'var(--muted)' }}>You are not signed in.</p>
            )}
          </section>

          <section className="card p-6 md:p-8">
            <h2 className="text-xl font-bold mt-0 mb-4">Writing pad</h2>
            <p className="mt-0" style={{ color: 'var(--muted)' }}>You can change the writing-pad reminder shown before whiteboard sessions.</p>
            <div className="flex gap-3 flex-wrap">
              <button className={`btn ${settings.writingPadConfirmed === true ? 'btn-primary' : 'btn-secondary'}`} onClick={() => updateSettings({ writingPadConfirmed: true })}>I'm using a writing pad</button>
              <button className={`btn ${settings.writingPadConfirmed === false ? 'btn-primary' : 'btn-secondary'}`} onClick={() => updateSettings({ writingPadConfirmed: false })}>I'm using mouse/touch</button>
              <button className="btn btn-ghost" onClick={() => updateSettings({ writingPadConfirmed: null })}>Ask me again</button>
            </div>
          </section>

          <section className="card p-6 md:p-8">
            <h2 className="text-xl font-bold mt-0 mb-3">Privacy &amp; data</h2>
            <ul className="m-0 pl-5 space-y-2 mb-5" style={{ color: 'var(--muted)' }}>
              <li>The child's name is <strong style={{ color: 'var(--text)' }}>not sent</strong> to the prediction service.</li>
              <li>Only the handwriting image and target letter are sent for analysis.</li>
              <li>{historySource === 'cloud'
                ? <>Screening history is saved to your account (Firebase) when signed in. A local backup may also exist on this device.</>
                : user
                  ? <>Screening history for this account is stored in this browser (localStorage), with a local backup kept for offline use.</>
                  : <>Screening history is stored locally in this browser (localStorage). Sign in to save it to your account.</>}</li>
              <li>You can delete saved local data at any time.</li>
            </ul>
            {!user && <p className="mb-4"><Link to="/login" className="btn btn-secondary">Sign in / create account</Link></p>}
            <div className="p-4 rounded-xl mb-5" style={{ background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
              <div className="font-semibold">{historySource === 'cloud' ? 'Saved to your account' : 'Saved on this device'}</div>
              <div style={{ color: 'var(--muted)' }}>{history.length} screening report{history.length === 1 ? '' : 's'}{user?.email ? ` (${user.email})` : ''}</div>
            </div>
            <button className="btn btn-danger" onClick={handleClear}>Delete all data</button>
            {cleared && <p className="mt-3 mb-0 font-medium" style={{ color: 'var(--ok)' }} role="status">All data was deleted from this device.</p>}
          </section>

          <section className="card p-6 md:p-8">
            <h2 className="text-xl font-bold mt-0 mb-3">About this tool</h2>
            <p className="m-0" style={{ color: 'var(--muted)' }}>
              ReadRight is a screening aid for possible handwriting indicators related to dyslexia. It is not a medical diagnosis.
              If you have concerns, please consult a qualified professional such as an educational psychologist, paediatrician, or specialist.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
