import { Outlet, NavLink, Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import Disclaimer from './Disclaimer'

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

export default function Layout() {
  const { settings, updateSettings } = useApp()
  const { user, logOut, configured } = useAuth()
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
              <>
                <span className="text-sm font-medium px-2" style={{ color: 'var(--muted)' }} title={user.email || ''}>
                  {user.displayName || user.email}
                </span>
                <button className="btn btn-ghost !min-h-[40px] !px-3 text-sm" onClick={() => { void logOut() }}>Sign out</button>
              </>
            ) : (
              <NavLink to="/login" className={navLink} style={navStyle}>{configured ? 'Sign in' : 'Account'}</NavLink>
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
              <p className="text-[0.95rem] m-0" style={{ color: 'var(--muted)' }}>A friendly handwriting screening tool for parents and teachers.</p>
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

import type { AppSettings } from '../types'
