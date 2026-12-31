import { lazy, Suspense, useEffect, useState } from 'react'
import { BarChart3, Check, LayoutDashboard, Link2, Plus, Settings } from 'lucide-react'
import { LandingPage } from './features/landing/LandingPage.jsx'
import { AuthPage } from './features/auth/AuthPage.jsx'
import { FullScreenLoader, PageSkeleton } from './components/Loaders.jsx'
import { PageBoundary } from './components/PageBoundary.jsx'
import { Sidebar } from './layout/Sidebar.jsx'
import { Topbar } from './layout/Topbar.jsx'
import { normalizeLink } from './lib/format.js'
import { invalidateAnalyticsCache } from './hooks/useAnalytics.js'
import { api, tokenStore, checkBackend } from './services/api.js'

const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage.jsx').then(m => ({ default: m.DashboardPage })))
const CreateLinkPage = lazy(() => import('./features/links/CreateLinkPage.jsx').then(m => ({ default: m.CreateLinkPage })))
const ManageLinksPage = lazy(() => import('./features/links/ManageLinksPage.jsx').then(m => ({ default: m.ManageLinksPage })))
const AnalyticsPage = lazy(() => import('./features/analytics/AnalyticsPage.jsx').then(m => ({ default: m.AnalyticsPage })))
const SettingsPage = lazy(() => import('./features/settings/SettingsPage.jsx').then(m => ({ default: m.SettingsPage })))

function viewFromPath() {
  if (typeof window === 'undefined') return 'landing'
  const p = window.location.pathname.toLowerCase()
  if (p === '/login') return 'login'
  if (p === '/signup') return 'signup'
  return 'landing'
}

export default function ShortlyApp() {
  const [booting, setBooting] = useState(true)
  const [authed, setAuthed] = useState(false)
  const [publicView, setPublicView] = useState(viewFromPath)

  const navigatePublic = view => {
    setPublicView(view)
    if (typeof window !== 'undefined') {
      const target = view === 'login' ? '/login' : view === 'signup' ? '/signup' : '/'
      if (window.location.pathname !== target) window.history.pushState(null, '', target)
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }

  useEffect(() => {
    const onPop = () => setPublicView(viewFromPath())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const [user, setUser] = useState(null)
  const [page, setPage] = useState('dashboard')
  const [prevPage, setPrevPage] = useState('dashboard')
  const [theme, setTheme] = useState('light')
  const [defaultRange, setDefaultRange] = useState('7D')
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

  const goBack = () => setPage(prevPage || 'dashboard')

  useEffect(() => {
    let active = true
    const savedToken = tokenStore.get()

    if (!savedToken) {
      setBooting(false)
      try {
        if (!window.sessionStorage.getItem('shortly-warmed')) {
          window.sessionStorage.setItem('shortly-warmed', '1')
          checkBackend().catch(() => {})
        }
      } catch {
        checkBackend().catch(() => {})
      }
      return () => { active = false }
    }

    ;(async () => {
      try {
        const [{ user: me }, { links: mine }] = await Promise.all([api.me(), api.links()])
        if (!active) return
        setUser(me)
        setLinks(mine.map(normalizeLink))
        setAuthed(true)
      } catch {
        if (!active) return
        tokenStore.clear()
      } finally {
        if (active) setBooting(false)
      }
    })()

    return () => { active = false }
  }, [])

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem('shortly-theme')
      if (savedTheme === 'light' || savedTheme === 'dark') setTheme(savedTheme)
      const savedRange = window.localStorage.getItem('shortly-range')
      if (savedRange === '7D' || savedRange === '14D' || savedRange === '30D') setDefaultRange(savedRange)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { window.localStorage.setItem('shortly-theme', theme) } catch { /* ignore */ }
  }, [theme])

  const updateDefaultRange = next => {
    setDefaultRange(next)
    try { window.localStorage.setItem('shortly-range', next) } catch { /* ignore */ }
  }

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2800)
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
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.replaceState(null, '', '/')
    }
    setToast(`Welcome, ${data.user.name}`)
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
    invalidateAnalyticsCache()
    setUser(null)
    setLinks([])
    setAuthed(false)
    setPublicView('landing')
    setPage('dashboard')
    setPrevPage('dashboard')
    setToast('Signed out')
  }

  async function handleDeleteAccount() {
    await api.deleteAccount()
    tokenStore.clear()
    invalidateAnalyticsCache()
    setLinks([])
    setUser(null)
    setAuthed(false)
    setPublicView('landing')
    setPage('dashboard')
    setPrevPage('dashboard')
    setToast('Your account and links have been deleted')
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      {booting ? (
        <FullScreenLoader text="Opening your workspace" />
      ) : !authed ? (
        publicView === 'landing' ? (
          <LandingPage
            theme={theme}
            setTheme={setTheme}
            onOpenAuth={mode => navigatePublic(mode)}
          />
        ) : (
          <AuthPage
            key={publicView}
            theme={theme}
            setTheme={setTheme}
            initialMode={publicView === 'signup' ? 'signup' : 'login'}
            onBackHome={() => navigatePublic('landing')}
            onAuth={handleAuth}
          />
        )
      ) : (
        <div className="shell css-fade-in">
          <Sidebar page={page} setPage={go} open={sidebarOpen} onLogout={handleLogout} />
          {sidebarOpen && <button type="button" className="scrim" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}
          <div className="main-col">
            <Topbar
              page={page}
              search={globalSearch}
              setSearch={v => { setGlobalSearch(v); if (v) go('manage') }}
              theme={theme}
              setTheme={setTheme}
              onMenu={() => setSidebarOpen(true)}
              go={go}
              setSettingsSection={setSettingsSection}
              links={links}
              user={user}
              onLogout={handleLogout}
            />
            <main id="main-content" tabIndex={-1} key={page} className="content css-fade-up">
              <PageBoundary>
                <Suspense fallback={<PageSkeleton />}>
                  {page === 'dashboard' && <DashboardPage user={user} defaultRange={defaultRange} links={links} go={go} setSettingsSection={setSettingsSection} copy={copy} shortUrl={shortUrl} />}
                  {page === 'create' && <CreateLinkPage links={links} setLinks={setLinks} copy={copy} shortUrl={shortUrl} go={go} goBack={goBack} />}
                  {page === 'manage' && <ManageLinksPage user={user} links={links} setLinks={setLinks} query={globalSearch} setQuery={setGlobalSearch} copy={copy} shortUrl={shortUrl} setToast={setToast} go={go} />}
                  {page === 'analytics' && <AnalyticsPage defaultRange={defaultRange} links={links} />}
                  {page === 'settings' && (
                    <SettingsPage
                      setToast={setToast}
                      theme={theme}
                      setTheme={setTheme}
                      defaultRange={defaultRange}
                      setDefaultRange={updateDefaultRange}
                      links={links}
                      user={user}
                      setUser={setUser}
                      section={settingsSection}
                      setSection={setSettingsSection}
                      onLogout={handleLogout}
                      onDeleteAccount={handleDeleteAccount}
                      goBack={goBack}
                    />
                  )}
                </Suspense>
              </PageBoundary>
            </main>
          </div>
          <nav className="mobile-nav" aria-label="Mobile primary">
            {[
              ['dashboard', LayoutDashboard, 'Home'],
              ['create', Plus, 'Create'],
              ['manage', Link2, 'Links'],
              ['analytics', BarChart3, 'Stats'],
              ['settings', Settings, 'Settings'],
            ].map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                className={page === id ? 'active' : ''}
                aria-current={page === id ? 'page' : undefined}
                onClick={() => go(id)}
              >
                <Icon size={20} strokeWidth={1.85} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>
      )}

      {toast && (
        <div className="toast css-toast-in" role="status">
          <Check size={16} strokeWidth={2.2} /> {toast}
        </div>
      )}
    </>
  )
}
