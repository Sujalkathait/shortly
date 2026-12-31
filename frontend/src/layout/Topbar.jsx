import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, KeyRound, LogOut, Menu, Moon, Search, Sun, Trash2, UserRound, X } from 'lucide-react'
import { exportLinksCsv } from '../lib/format.js'

const PAGE_TITLES = {
  dashboard: 'Home',
  create: 'Create link',
  manage: 'Links',
  analytics: 'Analytics',
  settings: 'Settings',
}

function Topbar({ page, search, setSearch, theme, setTheme, onMenu, go, setSettingsSection, links, user, onLogout }) {
  const [menu, setMenu] = useState(false)
  const searchRef = useRef(null)

  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const openSettings = section => {
    setSettingsSection(section)
    go('settings')
    setMenu(false)
  }

  return (
    <header className="topbar">
      <button type="button" className="icon-btn menu-btn" aria-label="Open menu" onClick={onMenu}>
        <Menu size={20} strokeWidth={1.85} />
      </button>

      <span className="topbar-title">{PAGE_TITLES[page] || 'Home'}</span>

      <label className="search topbar-search">
        <Search size={16} strokeWidth={1.85} />
        <span className="sr-only">Search links</span>
        <input
          ref={searchRef}
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search links..."
        />
        {search ? (
          <button type="button" className="search-clear" aria-label="Clear search" onClick={() => setSearch('')}>
            <X size={14} strokeWidth={2} />
          </button>
        ) : (
          <kbd>Ctrl K</kbd>
        )}
      </label>

      <div className="top-actions">
        <button
          type="button"
          className="icon-btn"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun size={18} strokeWidth={1.85} /> : <Moon size={18} strokeWidth={1.85} />}
        </button>

        <div className="user-menu-wrap">
          <button
            type="button"
            className="user-chip"
            aria-haspopup="menu"
            aria-expanded={menu}
            onClick={() => setMenu(m => !m)}
          >
            <span className="avatar">{(user?.name || 'U')[0].toUpperCase()}</span>
            <span className="user-name">{user?.name || 'Account'}</span>
            <ChevronDown size={14} strokeWidth={2} />
          </button>

          {menu && (
            <>
              <button type="button" className="menu-scrim" aria-label="Close account menu" onClick={() => setMenu(false)} />
              <div className="menu user-menu css-fade-in" role="menu">
                <div className="user-menu-head">
                  <strong>{user?.name || 'Account'}</strong>
                  <small className="muted">{user?.email || ''}</small>
                </div>
                <button type="button" role="menuitem" onClick={() => openSettings('profile')}>
                  <UserRound size={15} strokeWidth={1.85} /> Profile &amp; preferences
                </button>
                <button type="button" role="menuitem" onClick={() => openSettings('password')}>
                  <KeyRound size={15} strokeWidth={1.85} /> Security &amp; sessions
                </button>
                <button type="button" role="menuitem" onClick={() => { exportLinksCsv(links); setMenu(false) }}>
                  <Download size={15} strokeWidth={1.85} /> Export links (CSV)
                </button>
                <button type="button" role="menuitem" onClick={() => openSettings('danger')}>
                  <Trash2 size={15} strokeWidth={1.85} /> Delete account
                </button>
                <div className="menu-sep" />
                <button type="button" role="menuitem" onClick={() => { setMenu(false); onLogout() }}>
                  <LogOut size={15} strokeWidth={1.85} /> Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export { Topbar }
