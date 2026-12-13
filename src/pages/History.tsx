import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { bandColor, bandLabel } from '../components/ScoreGauge'

export default function History() {
  const { history, removeScreening, historySource, historyLoading } = useApp()
  const { user } = useAuth()
  const [query, setQuery] = useState('')

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = q ? history.filter((r) => r.child.name.toLowerCase().includes(q)) : history
    const map = new Map<string, typeof filtered>()
    for (const r of filtered) {
      const key = r.child.id || r.child.name.toLowerCase()
      const arr = map.get(key) || []
      arr.push(r)
      map.set(key, arr)
    }
    return Array.from(map.entries()).map(([, records]) => ({
      childName: records[0].child.name,
      records: records.sort((a, b) => +new Date(b.date) - +new Date(a.date)),
    }))
  }, [history, query])

  return (
    <div className="container-page py-10 md:py-14">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-end justify-between gap-4 flex-wrap mb-8">
          <div>
            <span className="pill mb-4">{historySource === 'cloud' ? 'Saved to your account' : 'Saved on this device'}</span>
            <h1 className="section-title mt-4 mb-3">Screening history</h1>
            <p className="section-lead">
              {historySource === 'cloud'
                ? `Signed in${user?.email ? ` as ${user.email}` : ''}. Your screenings are saved to your account.`
                : user
                  ? `Signed in${user.email ? ` as ${user.email}` : ''}. Screenings for this account are kept in this browser.`
                  : 'Past screenings are stored in this browser. Sign in to save them to your account.'}
            </p>
            {!user && <Link to="/login" className="btn btn-secondary mt-2">Sign in / create account</Link>}
          </div>
          <Link to="/details?mode=whiteboard" className="btn btn-primary">New screening</Link>
        </div>
        {historyLoading && <p style={{ color: 'var(--muted)' }}>Loading your saved screenings...</p>}

        <div className="card p-5 mb-6">
          <label className="label" htmlFor="history-search">Find a child</label>
          <input id="history-search" className="input max-w-md" placeholder="Search by name..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        {grouped.length === 0 ? (
          <div className="card p-10 text-center">
            <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)' }} aria-hidden="true">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke="currentColor" strokeWidth="1.8"/><path d="M9 14l2 2 4-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
            </div>
            <h2 className="text-2xl font-bold mb-2 mt-0">No screenings yet</h2>
            <p className="mb-6" style={{ color: 'var(--muted)' }}>When you complete a screening, the report will appear here.</p>
            <Link to="/" className="btn btn-primary">Start a screening</Link>
          </div>
        ) : (
          <div className="space-y-8">
            {grouped.map((group) => (
              <section key={group.childName} aria-label={`Screenings for ${group.childName}`}>
                <h2 className="text-xl font-bold mb-4 flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full flex items-center justify-center text-base" style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)' }} aria-hidden="true">
                    {group.childName.charAt(0).toUpperCase()}
                  </span>
                  {group.childName}
                  <span className="text-sm font-medium" style={{ color: 'var(--muted)' }}>({group.records.length})</span>
                </h2>
                <div className="space-y-3">
                  {group.records.map((r) => (
                    <div key={r.id} className="card p-5 flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-4 flex-wrap">
                        <div>
                          <div className="font-semibold">{new Date(r.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                          <div className="text-sm" style={{ color: 'var(--muted)' }}>
                            {new Date(r.date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} · {r.mode === 'whiteboard' ? 'Whiteboard' : 'Photo upload'} · {r.summary.total} letters · {r.summary.reversal_count} reversal{r.summary.reversal_count === 1 ? '' : 's'}
                          </div>
                        </div>
                        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-bold" style={{ background: `${bandColor(r.summary.band)}18`, color: bandColor(r.summary.band), border: `1px solid ${bandColor(r.summary.band)}30` }}>
                          {bandLabel(r.summary.band)}
                        </span>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <Link to={`/results/${r.id}`} className="btn btn-secondary !min-h-[48px]">View report</Link>
                        <button className="btn btn-ghost !min-h-[48px]" onClick={() => { if (confirm('Delete this screening report? This cannot be undone.')) removeScreening(r.id) }} aria-label={`Delete screening from ${new Date(r.date).toLocaleDateString()}`}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
