import { useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import type { ScreeningRecord } from '../types'
import ScoreGauge, { bandColor, bandLabel } from '../components/ScoreGauge'
import ResultCard from '../components/ResultCard'
import Disclaimer from '../components/Disclaimer'
import { computeSummaryLocal } from '../api/client'

export default function Results() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { history } = useApp()
  const [downloading, setDownloading] = useState(false)
  const reportRef = useRef<HTMLDivElement>(null)

  const record: ScreeningRecord | undefined = (location.state as any)?.record || history.find((r) => r.id === id)

  const summary = useMemo(() => {
    if (!record) return null
    // Recompute locally to be safe/consistent.
    return computeSummaryLocal({ results: record.letters.map((l) => ({ letter: l.targetLetter, prediction: l.prediction, confidence: l.confidence })) })
  }, [record])

  if (!record || !summary) {
    return (
      <div className="container-page py-14 max-w-2xl mx-auto">
        <div className="card p-8 text-center">
          <h1 className="text-2xl font-bold mb-3">Screening not found</h1>
          <p style={{ color: 'var(--muted)' }}>We couldn't find this report. It may have been deleted.</p>
          <Link to="/history" className="btn btn-primary mt-4">Go to history</Link>
        </div>
      </div>
    )
  }

  const normalCount = summary.total - summary.reversal_count
  const reversalCount = summary.reversal_count
  const maxBar = Math.max(normalCount, reversalCount, 1)

  async function downloadPdf() {
    if (!reportRef.current || !record) return
    setDownloading(true)
    try {
      const { default: html2canvas } = await import('html2canvas')
      const { jsPDF } = await import('jspdf')
      const el = reportRef.current!
      const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#FBF7F0', useCORS: true })
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 10
      const imgWidth = pageWidth - margin * 2
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      let heightLeft = imgHeight
      let position = margin

      pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight)
      heightLeft -= (pageHeight - margin * 2)
      while (heightLeft > 0) {
        position = margin - (imgHeight - heightLeft)
        pdf.addPage()
        pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight)
        heightLeft -= (pageHeight - margin * 2)
      }

      const safeName = record.child.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()
      pdf.save(`readright-screening-${safeName || 'child'}.pdf`)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="container-page py-8 md:py-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6 no-print">
          <div>
            <span className="pill mb-3">Screening report</span>
            <h1 className="text-2xl md:text-3xl font-bold mt-3 mb-1">Results for {record.child.name}</h1>
            <p className="m-0" style={{ color: 'var(--muted)' }}>
              {new Date(record.date).toLocaleString()} · {record.mode === 'whiteboard' ? 'Whiteboard' : 'Photo upload'} · Age {record.child.age}
              {record.child.grade ? ` · ${record.child.grade}` : ''}
            </p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <button className="btn btn-primary" onClick={downloadPdf} disabled={downloading}>{downloading ? 'Preparing PDF...' : 'Download report (PDF)'}</button>
            <button className="btn btn-secondary" onClick={() => navigate('/')}>Start new screening</button>
          </div>
        </div>

        <div ref={reportRef} className="space-y-6">
          {/* Report header for PDF */}
          <div className="card p-6 md:p-8" style={{ background: 'var(--surface)' }}>
            <div className="flex items-start justify-between gap-6 flex-wrap">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 7.5C6 6.11929 7.11929 5 8.5 5H18V17.5C18 18.3284 17.3284 19 16.5 19H8.5C7.11929 19 6 17.8807 6 16.5V7.5Z" stroke="currentColor" strokeWidth="1.8"/><path d="M9 9H15M9 12.5H13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                  </div>
                  <div>
                    <div className="font-bold text-xl">ReadRight Screening Report</div>
                    <div className="text-sm" style={{ color: 'var(--muted)' }}>Handwriting screening for possible dyslexia indicators</div>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-x-8 gap-y-1 text-[0.95rem]">
                  <p className="m-0"><span style={{ color: 'var(--muted)' }}>Child:</span> <strong>{record.child.name}</strong></p>
                  <p className="m-0"><span style={{ color: 'var(--muted)' }}>Age:</span> <strong>{record.child.age}</strong></p>
                  <p className="m-0"><span style={{ color: 'var(--muted)' }}>Grade:</span> <strong>{record.child.grade || '—'}</strong></p>
                  <p className="m-0"><span style={{ color: 'var(--muted)' }}>Date:</span> <strong>{new Date(record.date).toLocaleDateString()}</strong></p>
                  <p className="m-0"><span style={{ color: 'var(--muted)' }}>Run by:</span> <strong style={{ textTransform: 'capitalize' }}>{record.child.conductedBy}</strong></p>
                  <p className="m-0"><span style={{ color: 'var(--muted)' }}>Hand:</span> <strong style={{ textTransform: 'capitalize' }}>{record.child.dominantHand}</strong></p>
                </div>
              </div>
              <div className="px-4 py-3 rounded-xl" style={{ background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
                <div className="text-sm" style={{ color: 'var(--muted)' }}>Overall result</div>
                <div className="text-lg font-bold" style={{ color: bandColor(summary.band) }}>{bandLabel(summary.band)}</div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-[420px_1fr] gap-6">
            <div className="card p-6 md:p-8">
              <h2 className="text-xl font-bold mt-0 mb-6 text-center">Overall screening result</h2>
              <ScoreGauge value={summary.overall_confidence} band={summary.band} />
            </div>

            <div className="card p-6 md:p-8">
              <h2 className="text-xl font-bold mt-0 mb-5">Summary</h2>
              <div className="grid sm:grid-cols-3 gap-4 mb-8">
                <Stat label="Letters analysed" value={String(summary.total)} />
                <Stat label="Looked normal" value={String(normalCount)} tone="ok" />
                <Stat label="Possible reversals" value={String(reversalCount)} tone="warn" />
              </div>

              <h3 className="text-base font-bold mb-3 mt-0">Normal vs reversal</h3>
              <div className="space-y-4" aria-label="Bar chart showing normal versus reversal letters">
                <BarRow label="Normal" value={normalCount} max={maxBar} color="var(--ok)" />
                <BarRow label="Reversal" value={reversalCount} max={maxBar} color="var(--accent)" />
              </div>

              <div className="mt-8 p-4 rounded-xl" style={{ background: 'var(--bg-soft)' }}>
                <h3 className="text-base font-bold mt-0 mb-2">What this means</h3>
                <p className="m-0 text-[0.95rem]" style={{ color: 'var(--muted)' }}>
                  Letter reversals (like writing <strong style={{ color: 'var(--text)' }}>b</strong> as <strong style={{ color: 'var(--text)' }}>d</strong>) can be common in young children. This tool flags patterns that may be worth watching. It cannot diagnose dyslexia.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold mb-4">Per-letter results</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {record.letters.map((r, i) => <ResultCard key={r.id} result={r} index={i} />)}
            </div>
          </div>

          <Disclaimer />
        </div>

        <div className="mt-8 flex gap-3 flex-wrap no-print">
          <button className="btn btn-primary" onClick={downloadPdf} disabled={downloading}>{downloading ? 'Preparing PDF...' : 'Download report (PDF)'}</button>
          <Link to="/details?mode=whiteboard" className="btn btn-secondary">Start new screening</Link>
          <Link to="/history" className="btn btn-ghost">View history</Link>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'warn' }) {
  const bg = tone === 'ok' ? 'var(--ok-soft)' : tone === 'warn' ? 'var(--accent-soft)' : 'var(--bg-soft)'
  const color = tone === 'ok' ? '#2f6a52' : tone === 'warn' ? '#7a5600' : 'var(--text)'
  return (
    <div className="rounded-xl p-4" style={{ background: bg }}>
      <div className="text-2xl font-bold" style={{ color }}>{value}</div>
      <div className="text-sm" style={{ color: 'var(--muted)' }}>{label}</div>
    </div>
  )
}

function BarRow({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max === 0 ? 0 : (value / max) * 100
  return (
    <div>
      <div className="flex justify-between text-sm mb-1"><span className="font-medium">{label}</span><span style={{ color: 'var(--muted)' }}>{value}</span></div>
      <div className="h-4 rounded-full overflow-hidden" style={{ background: '#eaeeec' }}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color, minWidth: value > 0 ? 8 : 0 }} />
      </div>
    </div>
  )
}
