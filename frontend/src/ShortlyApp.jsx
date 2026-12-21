'use client'

import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { BarChart3, Check, LayoutDashboard, Link2, Plus, Settings } from 'lucide-react'
import { AuthPage } from './features/auth/AuthPage.jsx'
import { PageBoundary } from './components/PageBoundary.jsx'
import { Sidebar } from './layout/Sidebar.jsx'
import { Topbar } from './layout/Topbar.jsx'
import { normalizeLink } from './lib/format.js'
import { fadeUp } from './lib/ui.js'
import { api, tokenStore, checkBackend } from './services/api.js'

const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage.jsx').then(m => ({ default: m.DashboardPage })))
const CreateLinkPage = lazy(() => import('./features/links/CreateLinkPage.jsx').then(m => ({ default: m.CreateLinkPage })))
const ManageLinksPage = lazy(() => import('./features/links/ManageLinksPage.jsx').then(m => ({ default: m.ManageLinksPage })))
const AnalyticsPage = lazy(() => import('./features/analytics/AnalyticsPage.jsx').then(m => ({ default: m.AnalyticsPage })))
const SettingsPage = lazy(() => import('./features/settings/SettingsPage.jsx').then(m => ({ default: m.SettingsPage })))

export default function ShortlyApp() {
  const [authed, setAuthed] = useState(false)
  const [user, setUser] = useState(null)
  const [connection, setConnection] = useState('checking')
  const [connectionAttempt, setConnectionAttempt] = useState(0)
  const [page, setPage] = useState('dashboard')
  const [prevPage, setPrevPage] = useState('dashboard')
  const [theme, setTheme] = useState('dark')
  const [links, setLinks] = useState([])
  const [toast, setToast] = useState('')
  const [globalSearch, setGlobalSearch] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [settingsSection, setSettingsSection] = useState('profile')

  const go = next => {
    setPage(current => {
      if (next !== current) setPrevPage(current)
      return next
    })
    setSidebarOpen(false)
  }

  const goBack = () => {
    setPage(prevPage || 'dashboard')
  }

  // Restore a saved session when the backend is reachable.
  useEffect(() => {
    let active = true
    ;(async () => {
      const up = await checkBackend()
      if (!active) return
      setConnection(up ? 'ready' : 'offline')
      if (up && tokenStore.get()) {
        try {
          const [{ user: me }, { links: mine }] = await Promise.all([api.me(), api.links()])
          setUser(me)
          setLinks(mine.map(normalizeLink))
          setAuthed(true)
        } catch { tokenStore.clear() }
      }
    })()
    return () => { active = false }
  }, [connectionAttempt])

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') setSidebarOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const copy = async (text, msg = 'Link copied to clipboard') => {
    try { await navigator.clipboard.writeText(text) } catch { /* clipboard unavailable */ }
    setToast(msg)
  }

  const shortUrl = l => {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    return `${origin}/${l.code}`
  }

  async function enterWith(data) {
    tokenStore.set(data.token)
    setUser(data.user)
    const { links: mine } = await api.links()
    setLinks(mine.map(normalizeLink))
    setAuthed(true)
    setToast(`Welcome back, ${data.user.name}`)
  }

  async function handleAuth(kind, { name, email, password }) {
    try {
      const data = kind === 'signup'
        ? await api.signup(name, email, password)
        : await api.login(email, password)
      await enterWith(data)
      return null
    } catch (e) { return e.message }
  }

  async function handleLogout() {
    try { await api.logout() } catch { /* already signed out */ }
    tokenStore.clear()
    setUser(null)
    setLinks([])
    setAuthed(false)
    setPage('dashboard')
    setPrevPage('dashboard')
  }

  async function handleDeleteAccount(password) {
    await api.deleteAccount(password)
    tokenStore.clear()
    setLinks([])
    setUser(null)
    setAuthed(false)
    setPage('dashboard')
    setPrevPage('dashboard')
    setToast('Your account and links have been deleted')
  }

  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#main-content">Skip to content</a>
      {connection !== 'ready' ? (
        <main className="connection-page" id="main-content" tabIndex={-1}>
          <section className="card connection-card">
            <p className="connection-brand">Shortly</p>
            <h1>{connection === 'checking' ? 'Connecting to Shortly' : 'Could not connect'}</h1>
            <p className="muted" role={connection === 'checking' ? 'status' : 'alert'}>
              {connection === 'checking' ? 'Loading your workspace…' : 'Backend server is not reachable right now. Please try again.'}
            </p>
            {connection === 'offline' && <button className="btn-primary" onClick={() => {
              setConnection('checking')
              setConnectionAttempt(n => n + 1)
            }}>Try again</button>}
          </section>
        </main>
      ) : !authed
        ? <AuthPage key="auth" theme={theme} setTheme={setTheme} onAuth={handleAuth} />
        : (
          <motion.div key="app" className="shell" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .3 }}>
            <Sidebar page={page} setPage={go} open={sidebarOpen} onLogout={handleLogout} />
            {sidebarOpen && <button className="scrim" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}
            <div className="main-col">
              <Topbar search={globalSearch} setSearch={v => { setGlobalSearch(v); if (v) go('manage') }}
                theme={theme} setTheme={setTheme} onMenu={() => setSidebarOpen(true)}
                go={go} setSettingsSection={setSettingsSection} links={links} user={user}
                onLogout={handleLogout}
              />
              <AnimatePresence mode="wait">
                <motion.main id="main-content" tabIndex={-1} key={page} className="content" {...fadeUp} transition={{ duration: .28 }}>
                  <PageBoundary>
                    <Suspense fallback={<div className="page-loading" role="status">Loading page…</div>}>
                      {page === 'dashboard' && <DashboardPage links={links} go={go} copy={copy} shortUrl={shortUrl} />}
                      {page === 'create' && <CreateLinkPage links={links} setLinks={setLinks} copy={copy} shortUrl={shortUrl} go={go} goBack={goBack} />}
                      {page === 'manage' && <ManageLinksPage links={links} setLinks={setLinks} query={globalSearch} setQuery={setGlobalSearch} copy={copy} shortUrl={shortUrl} setToast={setToast} go={go} />}
                      {page === 'analytics' && <AnalyticsPage links={links} />}
                      {page === 'settings' && <SettingsPage setToast={setToast} theme={theme} setTheme={setTheme} links={links}
                        user={user} setUser={setUser}
                        section={settingsSection} setSection={setSettingsSection}
                        onDeleteAccount={handleDeleteAccount} goBack={goBack} />}
                    </Suspense>
                  </PageBoundary>
                </motion.main>
              </AnimatePresence>
            </div>
            <nav className="mobile-nav" aria-label="Primary">
              {[['dashboard', LayoutDashboard, 'Home'], ['create', Plus, 'Create'], ['manage', Link2, 'Links'],
                ['analytics', BarChart3, 'Stats'], ['settings', Settings, 'Settings']].map(([id, Icon, label]) => (
                <button key={id} className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined}
                  onClick={() => go(id)}>
                  <Icon size={20} /><span>{label}</span>
                </button>
              ))}
            </nav>
          </motion.div>
        )}

      <AnimatePresence>
        {toast && (
          <motion.div className="toast" role="status" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            <Check size={16} /> {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
