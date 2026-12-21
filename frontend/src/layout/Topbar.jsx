import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, LogOut, Menu, Search, Sun, Moon, Trash2, Download, KeyRound, UserRound } from 'lucide-react'
import { exportLinksCsv } from '../lib/format.js'

function Topbar({ search, setSearch, theme, setTheme, onMenu, go, setSettingsSection, links, user, onLogout }) {
  const [menu, setMenu] = useState(false)
  const searchRef = useRef(null)
  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); searchRef.current?.focus() }
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const openSettings = section => { setSettingsSection(section); go('settings'); setMenu(false) }
  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" aria-label="Open menu" onClick={onMenu}><Menu size={20} /></button>
      <label className="search"><Search size={16} /><span className="sr-only">Search links</span>
        <input ref={searchRef} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search links" />
        <kbd>Ctrl K</kbd>
      </label>
      <div className="top-actions">
        <button className="icon-btn" aria-label="Toggle theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
        <div className="user-menu-wrap">
          <button className="user-chip" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            <span className="avatar">{(user?.name || 'D')[0].toUpperCase()}</span><span className="user-name">{user?.name || 'DemoUser'}</span><ChevronDown size={14} />
          </button>
          <AnimatePresence>
            {menu && (
              <>
                <button className="menu-scrim" aria-label="Close account menu" onClick={() => setMenu(false)} />
                <motion.div className="menu user-menu" role="menu" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: .16 }}>
                  <div className="user-menu-head"><strong>{user?.name || 'DemoUser'}</strong><small className="muted">{user?.email || 'demo@example.com'}</small></div>
                  <button role="menuitem" onClick={() => openSettings('profile')}><UserRound size={15} /> Profile &amp; settings</button>
                  <button role="menuitem" onClick={() => openSettings('password')}><KeyRound size={15} /> Change password</button>
                  <button role="menuitem" onClick={() => { exportLinksCsv(links); setMenu(false) }}><Download size={15} /> Export my links (CSV)</button>
                  <button role="menuitem" onClick={() => openSettings('danger')}><Trash2 size={15} /> Delete account</button>
                  <div className="menu-sep" />
                  <button role="menuitem" onClick={onLogout}><LogOut size={15} /> Log out</button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}

export { Topbar }
