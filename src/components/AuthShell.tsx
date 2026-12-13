import React from 'react'

interface AuthShellProps {
  title: string
  subtitle: string
  badge?: string
  children: React.ReactNode
}

function LogoMark({ size = 44 }: { size?: number }) {
  return (
    <div
      className="rounded-2xl flex items-center justify-center shrink-0"
      style={{
        width: size,
        height: size,
        background: 'var(--primary-soft)',
        color: 'var(--primary-strong)',
      }}
      aria-hidden="true"
    >
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none">
        <path d="M6 7.5C6 6.11929 7.11929 5 8.5 5H18V17.5C18 18.3284 17.3284 19 16.5 19H8.5C7.11929 19 6 17.8807 6 16.5V7.5Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M9 9H15M9 12.5H13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M6 16.5C6 15.6716 6.67157 15 7.5 15H18" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    </div>
  )
}

function Illustration() {
  return (
    <svg viewBox="0 0 440 340" className="w-full max-w-[430px]" role="img" aria-label="A friendly pencil writing letters on a page">
      <circle cx="82" cy="72" r="44" fill="var(--accent-soft)" />
      <circle cx="372" cy="54" r="26" fill="var(--primary-soft)" />
      <circle cx="396" cy="268" r="18" fill="var(--accent-soft)" />
      <path d="M34 258c34-22 54-6 84-22" stroke="var(--border)" strokeWidth="3" strokeLinecap="round" fill="none" />

      {/* paper */}
      <rect x="62" y="86" width="316" height="210" rx="20" fill="var(--surface)" stroke="var(--border)" strokeWidth="2.5" />
      <rect x="62" y="86" width="316" height="210" rx="20" fill="none" stroke="var(--primary)" strokeOpacity="0.12" strokeWidth="10" />

      {/* guide lines */}
      <path d="M96 158h248M96 210h248M96 262h190" stroke="var(--border)" strokeWidth="2" strokeDasharray="7 8" strokeLinecap="round" />

      {/* letters */}
      <text x="120" y="196" fill="var(--primary-strong)" fontFamily="Lexend, system-ui, sans-serif" fontSize="64" fontWeight="700">b</text>
      <text x="196" y="248" fill="var(--primary)" fontFamily="Lexend, system-ui, sans-serif" fontSize="64" fontWeight="700">d</text>
      <text x="272" y="196" fill="var(--accent)" fontFamily="Lexend, system-ui, sans-serif" fontSize="54" fontWeight="700">p</text>

      {/* tick badge */}
      <circle cx="330" cy="122" r="20" fill="var(--ok-soft)" />
      <path d="M321 122l6 6 12-14" stroke="var(--ok)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      {/* pencil */}
      <g transform="rotate(-36 250 250)">
        <rect x="236" y="176" width="28" height="128" rx="8" fill="var(--accent)" />
        <rect x="236" y="176" width="28" height="18" rx="8" fill="#d9870e" />
        <path d="M236 304L250 330L264 304Z" fill="#f6e0b8" />
        <path d="M245 317L250 330L255 317Z" fill="#2B2B2B" />
        <rect x="236" y="194" width="28" height="8" fill="#ffffff" fillOpacity="0.35" />
      </g>

      {/* sparkles */}
      <path d="M348 178l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="var(--accent)" />
      <path d="M92 118l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="var(--primary)" fillOpacity="0.7" />
    </svg>
  )
}

export default function AuthShell({ title, subtitle, badge, children }: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      <div className="flex-1 grid lg:grid-cols-[1.02fr_0.98fr]">
        {/* Brand panel (desktop) */}
        <aside
          className="relative hidden lg:flex flex-col justify-between overflow-hidden p-10 xl:p-14"
          style={{
            background:
              'linear-gradient(158deg, var(--primary-soft) 0%, var(--bg-soft) 48%, var(--surface) 100%)',
            borderRight: '1px solid var(--border)',
          }}
        >
          <div
            className="absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-60"
            style={{ background: 'radial-gradient(circle, var(--accent-soft), transparent 68%)' }}
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-center gap-3">
              <LogoMark size={52} />
              <div>
                <div className="font-bold text-2xl leading-tight">ReadRight</div>
                <div className="text-[0.78rem] font-semibold tracking-wide" style={{ color: 'var(--muted)' }}>
                  HANDWRITING SCREENING
                </div>
              </div>
            </div>

            <h1 className="mt-12 mb-4 text-[clamp(2rem,3.4vw,3rem)] leading-[1.15] font-bold tracking-tight">
              Handwriting-based dyslexia screening for clinicians
            </h1>
            <p className="m-0 max-w-md text-lg" style={{ color: 'var(--muted)' }}>
              A calm, focused workspace for spotting letter reversals and keeping screening records tidy.
            </p>

            <div className="mt-10 mb-8">
              <Illustration />
            </div>

            <ul className="list-none p-0 m-0 space-y-3 max-w-md">
              {[
                'Designed for quiet, unhurried sessions',
                'Reversal patterns and confidence at a glance',
                'Records stay on this device or your account',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-[0.98rem]">
                  <span
                    className="mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: 'var(--surface)', color: 'var(--primary-strong)' }}
                    aria-hidden="true"
                  >
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8.5l3.2 3.2L13 4.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative mt-10 mb-0 text-[0.82rem]" style={{ color: 'var(--muted)' }}>
            This tool is a screening aid, not a diagnostic device.
          </p>
        </aside>

        {/* Form panel */}
        <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8 lg:py-14">
          <div className="w-full max-w-[540px]">
            <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
              <LogoMark />
              <div>
                <div className="font-bold text-xl leading-tight">ReadRight</div>
                <div className="text-[0.72rem] font-semibold tracking-wide" style={{ color: 'var(--muted)' }}>
                  HANDWRITING SCREENING
                </div>
              </div>
            </div>

            <div className="card p-6 sm:p-8">
              {badge && (
                <p className="pill mb-4" style={{ marginTop: 0 }}>
                  {badge}
                </p>
              )}
              <h2 className="text-2xl sm:text-3xl font-bold mt-0 mb-2 tracking-tight">{title}</h2>
              <p className="mt-0 mb-6" style={{ color: 'var(--muted)' }}>
                {subtitle}
              </p>
              {children}
            </div>

            <p className="mt-6 mb-0 text-center text-sm" style={{ color: 'var(--muted)' }}>
              This tool is a screening aid, not a diagnostic device.
            </p>
          </div>
        </main>
      </div>
    </div>
  )
}
