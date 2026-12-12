import type { LetterResult } from '../types'

export default function ResultCard({ result, index }: { result: LetterResult; index: number }) {
  const isNormal = result.prediction === 'normal'
  const pct = Math.round(result.confidence * 100)
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="text-sm font-semibold" style={{ color: 'var(--muted)' }}>Letter {index + 1}</div>
          <div className="text-3xl font-bold" style={{ color: 'var(--primary-strong)' }}>{result.targetLetter}</div>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-bold" style={{
          background: isNormal ? 'var(--ok-soft)' : 'var(--accent-soft)',
          color: isNormal ? '#2f6a52' : '#7a5600',
          border: `1px solid ${isNormal ? '#cfe5d9' : '#f0dea8'}`,
        }} aria-label={isNormal ? 'Normal' : 'Possible reversal'}>
          {isNormal ? <CheckIcon /> : <FlipIcon />}
          {isNormal ? 'Normal' : 'Reversal'}
        </div>
      </div>
      <div className="rounded-xl border p-3 flex items-center justify-center mb-4" style={{ background: '#FFFFFF', borderColor: 'var(--border)', minHeight: 140 }}>
        <img src={result.imageDataUrl} alt={`Handwritten letter ${result.targetLetter}`} className="max-h-[120px] w-auto object-contain" />
      </div>
      <div className="flex items-center justify-between text-sm mb-2">
        <span style={{ color: 'var(--muted)' }}>Confidence</span>
        <span className="font-bold">{pct}%</span>
      </div>
      <div className="h-2.5 rounded-full overflow-hidden" style={{ background: '#e9ecea' }} aria-hidden="true">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: isNormal ? 'var(--ok)' : 'var(--accent)' }} />
      </div>
      <p className="mt-3 mb-0 text-sm" style={{ color: 'var(--muted)' }}>
        {isNormal ? 'This letter looks the way we expect.' : 'This letter may be mirrored or reversed.'}
      </p>
    </div>
  )
}

function CheckIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
function FlipIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 7h8M8 7l2-2M8 7l2 2M16 17H8m8 0l-2-2m2 2l-2 2M12 5v14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
