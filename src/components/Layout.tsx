import { useEffect, useRef, useState } from 'react'
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import Disclaimer from './Disclaimer'
import type { AppSettings } from '../types'

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3 no-underline" aria-label="ReadRight home">
      <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)' }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 7.5C6 6.11929 7.11929 5 8.5 5H18V17.5C18 18.3284 17.3284 19 16.5 19H8.5C7.11929 19 6 17.8807 6 16.5V7.5Z" stroke="currentColor" strokeWidth="1.8"/>
          <path d="M9 9H15M9 12.5H13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          <path d="M6 16.5C6 15.6716 6.67157 15 7.5 15H18" stroke="currentColor" strokeWidth="1.8"/>
        </svg>
      </div>
      <div>
        <div className="font-bold text-[1.15rem] leading-tight" style={{ color: 'var(--text)' }}>ReadRight</div>
        <div className="text-[0.72rem] font-medium tracking-wide" style={{ color: 'var(--muted)' }}>Handwriting Screening</div>
      </div>
    </Link>
  )
}

const navLink = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-2 rounded-xl text-[0.95rem] font-semibold no-underline transition-colors ${isActive ? '' : 'hover:bg-[var(--bg-soft)]'}`
const navStyle = ({ isActive }: { isActive: boolean }) => ({
  color: isActive ? 'var(--primary-strong)' : 'var(--text)',
  background: isActive ? 'var(--primary-soft)' : 'transparent',
})

function initials(name: string, email: string): string {
  const source = name.trim() || email.split('@')[0] || 'R'
  const letters = source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
  return letters || 'R'
}

function AccountMenu() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        menuRef.current?.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')?.focus()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!user) return null

  const name = user.displayName || user.email
  const clinic = user.clinic || (user.provider === 'mock' ? 'Demo account' : '')

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        className="flex items-center gap-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-[var(--bg-soft)]"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <span
          className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
          style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)' }}
          aria-hidden="true"
        >
          {initials(user.displayName, user.email)}
        </span>
        <span className="text-left hidden sm:block max-w-[190px]">
          <span className="block text-sm font-semibold leading-tight truncate">{name}</span>
          <span className="block text-[0.72rem] leading-tight truncate" style={{ color: 'var(--muted)' }}>
            {clinic || user.email}
          </span>
        </span>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: 'var(--muted)' }}>
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account"
          className="absolute right-0 mt-2 w-72 card p-2 z-50"
          style={{ boxShadow: 'var(--shadow, 0 12px 32px rgba(20, 30, 30, 0.14))' }}
        >
          <div className="px-3 py-2">
            <div className="font-semibold truncate">{name}</div>
            <div className="text-sm truncate" style={{ color: 'var(--muted)' }}>{user.email}</div>
            {user.clinic && <div className="text-sm truncate" style={{ color: 'var(--muted)' }}>{user.clinic}</div>}
            {user.profession && <div className="text-xs mt-1 truncate" style={{ color: 'var(--muted)' }}>{user.profession}</div>}
            <div className="text-[0.7rem] mt-2 uppercase tracking-wide font-semibold" style={{ color: 'var(--primary-strong)' }}>
              {user.provider === 'mock' ? 'Demo account' : user.provider === 'firebase' ? 'Cloud account' : 'Clinic account'}
            </div>
          </div>
          <div className="h-px my-1" style={{ background: 'var(--border)' }} />
          <Link
            role="menuitem"
            to="/settings"
            className="block px-3 py-2.5 rounded-lg text-[0.95rem] font-semibold no-underline hover:bg-[var(--bg-soft)]"
            style={{ color: 'var(--text)' }}
            onClick={() => setOpen(false)}
          >
            Settings
          </Link>
          <button
            role="menuitem"
            type="button"
            className="w-full text-left px-3 py-2.5 rounded-lg text-[0.95rem] font-semibold hover:bg-[var(--bg-soft)]"
            style={{ color: 'var(--danger)', background: 'transparent', border: 0, cursor: 'pointer' }}
            onClick={() => {
              setOpen(false)
              void logout('manual')
            }}
          >
            Log out
          </button>
        </div>
      )}
    </div>
  )
}

export default function Layout() {
  const { settings, updateSettings } = useApp()
  const { user } = useAuth()
  const location = useLocation()

  // The account screens intentionally have no app navigation.
  if (location.pathname === '/login' || location.pathname === '/signup' || location.pathname === '/forgot-password') {
    return <Outlet />
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 btn btn-primary">Skip to content</a>
      <header className="sticky top-0 z-40 border-b" style={{ background: 'color-mix(in srgb, var(--bg) 88%, white)', backdropFilter: 'blur(10px)', borderColor: 'var(--border)' }}>
        <div className="container-page py-3 flex items-center justify-between gap-4 flex-wrap">
          <Logo />
          <nav aria-label="Main navigation" className="flex items-center gap-1 flex-wrap">
            <NavLink to="/" end className={navLink} style={navStyle}>Home</NavLink>
            <NavLink to="/history" className={navLink} style={navStyle}>History</NavLink>
            <NavLink to="/about" className={navLink} style={navStyle}>About &amp; Help</NavLink>
            <NavLink to="/settings" className={navLink} style={navStyle}>Settings</NavLink>
          </nav>
          <div className="flex items-center gap-2 flex-wrap">
            {user ? (
              <AccountMenu />
            ) : (
              <NavLink to="/login" className={navLink} style={navStyle}>Sign in</NavLink>
            )}
            <label className="text-sm font-medium" style={{ color: 'var(--muted)' }} htmlFor="theme-select">Theme</label>
            <select id="theme-select" className="select !min-h-[44px] !w-auto !py-2 !pr-8 text-sm" value={settings.theme} onChange={(e) => updateSettings({ theme: e.target.value as AppSettings['theme'] })} aria-label="Colour theme">
              <option value="cream">Soft cream</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 border-t" style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)' }}>
        <div className="container-page py-10">
          <div className="grid md:grid-cols-3 gap-8 items-start">
            <div>
              <div className="font-bold text-lg mb-2" style={{ color: 'var(--text)' }}>ReadRight</div>
              <p className="text-[0.95rem] m-0" style={{ color: 'var(--muted)' }}>A friendly handwriting screening tool for clinicians.</p>
            </div>
            <div>
              <div className="font-semibold mb-2">Quick links</div>
              <ul className="list-none p-0 m-0 space-y-2 text-[0.95rem]">
                <li><Link to="/about">How it works</Link></li>
                <li><Link to="/history">Screening history</Link></li>
                <li><Link to="/settings">Privacy &amp; settings</Link></li>
              </ul>
            </div>
            <div>
              <Disclaimer compact />
            </div>
          </div>
          <p className="mt-8 mb-0 text-sm" style={{ color: 'var(--muted)' }}>© {new Date().getFullYear()} ReadRight. Made with care for children.</p>
        </div>
      </footer>
    </div>
  )
}
