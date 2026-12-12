import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { clearAllData } from '../utils/storage'

export default function Settings() {
  const { settings, updateSettings, wipeAllData, history } = useApp()
  const [cleared, setCleared] = useState(false)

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
              <li>Screening history is stored locally in this browser (localStorage).</li>
              <li>You can delete all saved data at any time.</li>
            </ul>
            <div className="p-4 rounded-xl mb-5" style={{ background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
              <div className="font-semibold">Saved on this device</div>
              <div style={{ color: 'var(--muted)' }}>{history.length} screening report{history.length === 1 ? '' : 's'}</div>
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
