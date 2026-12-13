export default function FullPageLoader({ label = 'Checking your session…' }: { label?: string }) {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-5 px-6 text-center"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
      role="status"
      aria-live="polite"
    >
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center"
        style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)' }}
        aria-hidden="true"
      >
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
          <path d="M6 7.5C6 6.11929 7.11929 5 8.5 5H18V17.5C18 18.3284 17.3284 19 16.5 19H8.5C7.11929 19 6 17.8807 6 16.5V7.5Z" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9 9H15M9 12.5H13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6 16.5C6 15.6716 6.67157 15 7.5 15H18" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </div>
      <div>
        <div className="font-bold text-lg mb-1">ReadRight</div>
        <p className="m-0 text-sm" style={{ color: 'var(--muted)' }}>
          {label}
        </p>
      </div>
      <span
        className="inline-block w-6 h-6 rounded-full animate-spin"
        style={{ border: '2px solid var(--border)', borderTopColor: 'var(--primary)' }}
        aria-hidden="true"
      />
    </div>
  )
}
