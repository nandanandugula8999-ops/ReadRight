export default function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={compact ? 'text-sm' : 'card p-5 md:p-6'}
      style={compact ? { color: 'var(--muted)' } : { background: 'var(--accent-soft)', borderColor: '#f0dfa8' }}
      role="note"
      aria-label="Screening disclaimer"
    >
      <div className="flex gap-3 items-start">
        <span className="mt-0.5 inline-flex shrink-0 w-8 h-8 rounded-full items-center justify-center" style={{ background: '#f6e4a8', color: '#7a5a00' }} aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 8v5m0 3h.01M10.3 4.5l-7.4 12.8A2 2 0 004.6 20h14.8a2 2 0 001.7-2.7l-7.4-12.8a2 2 0 00-3.4 0z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
        </span>
        <p className={compact ? 'm-0' : 'm-0 text-[0.98rem]'} style={{ color: compact ? 'var(--muted)' : '#5f4700' }}>
          <strong>Screening aid, not a diagnosis.</strong> This tool looks for possible handwriting patterns only. Only a qualified professional (such as an educational psychologist, paediatrician, or specialist) can diagnose dyslexia. Please consult one if you have concerns.
        </p>
      </div>
    </div>
  )
}
