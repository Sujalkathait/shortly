import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MonitorSmartphone,
  Settings,
  Trash2,
  TriangleAlert,
  UserRound,
  X,
} from 'lucide-react'
import { exportLinksCsv, timeAgo } from '../../lib/format.js'
import { DotsLoader, Spinner } from '../../components/Loaders.jsx'
import { useGsapScope } from '../../lib/gsap.js'
import { api } from '../../services/api.js'

function SettingsPage({
  setToast,
  theme,
  setTheme,
  defaultRange = '7D',
  setDefaultRange,
  links,
  user,
  setUser,
  section,
  setSection,
  onLogout,
  onDeleteAccount,
  goBack,
}) {
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileDone, setProfileDone] = useState(false)

  const [tracking, setTracking] = useState(user?.preferences?.tracking ?? true)
  const [preview, setPreview] = useState(user?.preferences?.preview ?? false)
  const [sessions, setSessions] = useState([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [sessionsError, setSessionsError] = useState('')

  useEffect(() => {
    api.sessions()
      .then(({ sessions: rows }) => setSessions(rows.map(r => ({
        id: r.id,
        device: r.device,
        current: r.current,
        where: r.current ? 'This device' : 'Signed in',
        when: r.current ? 'Active now' : timeAgo(r.last_seen_at),
      }))))
      .catch(err => setSessionsError(err.message || 'Could not load active sessions.'))
      .finally(() => setSessionsLoading(false))
  }, [])

  const saveProfile = async e => {
    e.preventDefault()
    setProfileDone(false)
    if (name.trim().length < 2) return setProfileError('Name must be at least 2 characters.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setProfileError('Enter a valid email address.')
    setProfileError('')
    setProfileBusy(true)
    try {
      const { user: updated } = await api.updateProfile(name.trim(), email.trim())
      setUser(updated)
      setProfileDone(true)
      setToast('Profile saved')
    } catch (err) {
      setProfileError(err.message)
    }
    setProfileBusy(false)
  }

  const savePref = async (key, value, setter) => {
    const prev = !value
    setter(value)
    try {
      const { preferences } = await api.preferences({ [key]: value })
      setUser(u => (u ? { ...u, preferences } : u))
      setToast('Preference updated')
    } catch (err) {
      setter(prev)
      setToast(err.message)
    }
  }

  const sections = [
    ['profile', UserRound, 'Profile & history'],
    ['password', KeyRound, 'Security & password'],
    ['preferences', Settings, 'Preferences & export'],
    ['danger', TriangleAlert, 'Delete account'],
  ]

  const panelRef = useRef(null)
  useGsapScope(panelRef, gsap => {
    gsap.fromTo(panelRef.current, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.22, ease: 'power2.out', clearProps: 'transform,opacity' })
  }, [section])

  return (
    <div className="settings-layout">
      <div>
        <button type="button" className="back-btn" onClick={goBack} style={{ marginBottom: '12px' }}>
          <ArrowLeft size={16} strokeWidth={1.85} /> Back
        </button>
        <h1 className="page-title">Settings</h1>
        <p className="muted settings-sub">{user?.email || ''}</p>
        <nav className="settings-nav" aria-label="Settings sections">
          {sections.map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              className={`${section === id ? 'active' : ''} ${id === 'danger' ? 'danger-link' : ''}`}
              aria-current={section === id ? 'page' : undefined}
              onClick={() => setSection(id)}
            >
              <Icon size={16} strokeWidth={1.85} /> {label}
            </button>
          ))}
        </nav>
        {onLogout && (
          <button type="button" className="btn-ghost settings-logout-btn" onClick={onLogout}>
            <LogOut size={15} strokeWidth={1.85} /> Log out
          </button>
        )}
      </div>

      <div ref={panelRef} key={section}>
        {section === 'profile' && (
          <section className="card settings">
            <h2>Profile</h2>
            <p className="muted small settings-intro">Update how your name and account email appear in your workspace.</p>
            <form onSubmit={saveProfile} noValidate>
              <label className="form-label">Display name
                <span className="field"><UserRound size={16} strokeWidth={1.85} /><input value={name} onChange={e => setName(e.target.value)} /></span>
              </label>
              <label className="form-label">Email address
                <span className="field"><Mail size={16} strokeWidth={1.85} /><input type="email" value={email} onChange={e => setEmail(e.target.value)} /></span>
              </label>
              {profileError && <p className="error" role="alert">{profileError}</p>}
              {profileDone && <p className="success" role="status"><Check size={15} strokeWidth={2.2} /> Profile saved.</p>}
              <button className="btn-primary settings-save" type="submit" disabled={profileBusy}>
                {profileBusy ? <Spinner size={15} label="Saving profile" /> : null}
                {profileBusy ? 'Saving…' : 'Save changes'}
              </button>
            </form>

            <div className="settings-block">
              <h3><MonitorSmartphone size={16} strokeWidth={1.85} /> Active sessions &amp; history</h3>
              {sessionsLoading ? (
                <p className="muted small">Loading <DotsLoader label="" /></p>
              ) : sessionsError ? (
                <p className="error" role="alert">{sessionsError}</p>
              ) : sessions.length === 0 ? (
                <p className="muted small">No active sessions found.</p>
              ) : (
                sessions.map(s => (
                  <div key={s.id} className="session-row">
                    <div>
                      <strong>{s.device}</strong>
                      <p className="muted small">{s.where} · {s.when}</p>
                    </div>
                    {s.current ? (
                      <span className="success-badge">Current</span>
                    ) : (
                      <button
                        type="button"
                        className="btn-ghost small-btn"
                        onClick={async () => {
                          try {
                            await api.revokeSession(s.id)
                            setSessions(prev => prev.filter(x => x.id !== s.id))
                            setToast('Session signed out')
                          } catch (err) { setToast(err.message) }
                        }}
                      >
                        Sign out
                      </button>
                    )}
                  </div>
                ))
              )}
              {sessions.length > 1 && (
                <button
                  type="button"
                  className="link-btn"
                  style={{ marginTop: '12px', display: 'inline-block' }}
                  onClick={async () => {
                    try {
                      await api.revokeOtherSessions()
                      setSessions(prev => prev.filter(s => s.current))
                      setToast('Signed out of all other devices')
                    } catch (err) { setToast(err.message) }
                  }}
                >
                  Sign out of all other devices
                </button>
              )}
            </div>
          </section>
        )}

        {section === 'password' && <ChangePassword setToast={setToast} />}

        {section === 'preferences' && (
          <section className="card settings">
            <h2>Preferences</h2>
            {[
              ['Click tracking', 'Record browser, device, and time for every click', tracking, v => savePref('tracking', v, setTracking)],
              ['Public link preview', 'Show title and destination before redirecting visitors', preview, v => savePref('preview', v, setPreview)],
            ].map(([t, d, v, set]) => (
              <div key={t} className="toggle-row">
                <div>
                  <strong>{t}</strong>
                  <p className="muted small">{d}</p>
                </div>
                <button type="button" role="switch" aria-checked={v} aria-label={t} className={`switch ${v ? 'on' : ''}`} onClick={() => set(!v)}>
                  <span />
                </button>
              </div>
            ))}

            <div className="toggle-row">
              <div>
                <strong>Theme</strong>
                <p className="muted small">Saved on this browser</p>
              </div>
              <div className="seg" role="group" aria-label="Theme">
                <button type="button" className={theme === 'light' ? 'active' : ''} onClick={() => setTheme('light')}>Light</button>
                <button type="button" className={theme === 'dark' ? 'active' : ''} onClick={() => setTheme('dark')}>Dark</button>
              </div>
            </div>

            {setDefaultRange && (
              <div className="toggle-row">
                <div>
                  <strong>Default analytics range</strong>
                  <p className="muted small">Initial window on Home and Analytics</p>
                </div>
                <div className="seg" role="group" aria-label="Default analytics range">
                  {['7D', '14D', '30D'].map(r => (
                    <button key={r} type="button" className={defaultRange === r ? 'active' : ''} onClick={() => { setDefaultRange(r); setToast(`Default range set to ${r}`) }}>{r}</button>
                  ))}
                </div>
              </div>
            )}

            <div className="settings-block">
              <h3><Download size={16} strokeWidth={1.85} /> Export your data</h3>
              <p className="muted small">Download all {links.length} links with click counts as a CSV file.</p>
              <button type="button" className="btn-ghost" onClick={() => { exportLinksCsv(links); setToast('shortly-links.csv downloaded') }}>
                <Download size={15} strokeWidth={1.85} /> Export links (CSV)
              </button>
            </div>
          </section>
        )}

        {section === 'danger' && <DeleteAccount links={links} onDeleteAccount={onDeleteAccount} />}
      </div>
    </div>
  )
}

function PasswordField({ label, value, onChange, autoComplete, hint }) {
  const [show, setShow] = useState(false)
  return (
    <label className="form-label">{label}
      <span className="field">
        <Lock size={16} strokeWidth={1.85} />
        <input type={show ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} autoComplete={autoComplete} />
        <button type="button" className="eye" aria-label={show ? `Hide ${label}` : `Show ${label}`} onClick={() => setShow(!show)}>
          {show ? <EyeOff size={17} strokeWidth={1.85} /> : <Eye size={17} strokeWidth={1.85} />}
        </button>
      </span>
      {hint}
    </label>
  )
}

function ChangePassword({ setToast }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const strength = !next ? 0 : [next.length >= 8, /[A-Z]/.test(next), /\d/.test(next), /[^A-Za-z0-9]/.test(next)].filter(Boolean).length
  const strengthLabel = ['', 'Weak', 'Okay', 'Good', 'Strong'][strength]

  const submit = async e => {
    e.preventDefault()
    setDone(false)
    if (current.length < 6) return setError('Enter your current password.')
    if (next.length < 8) return setError('New password must be at least 8 characters.')
    if (next === current) return setError('New password must be different from your current password.')
    if (next !== confirm) return setError('New password and confirmation do not match.')
    setError('')
    setBusy(true)
    try {
      await api.changePassword(current, next)
      setCurrent('')
      setNext('')
      setConfirm('')
      setDone(true)
      setToast('Password changed. Other devices have been signed out.')
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  return (
    <section className="card settings">
      <h2>Change password</h2>
      <p className="muted small settings-intro">Use at least 8 characters. Updating your password signs out other devices automatically.</p>
      <form onSubmit={submit} noValidate>
        <PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PasswordField
          label="New password"
          value={next}
          onChange={setNext}
          autoComplete="new-password"
          hint={next && (
            <span className="strength">
              <span className="strength-track"><span style={{ width: `${strength * 25}%` }} data-level={strength} /></span>
              {strengthLabel}
            </span>
          )}
        />
        <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        {error && <p className="error" role="alert">{error}</p>}
        {done && <p className="success" role="status"><Check size={15} strokeWidth={2.2} /> Password updated successfully.</p>}
        <button className="btn-primary settings-save" type="submit" disabled={busy}>
          {busy ? <Spinner size={15} label="Updating password" /> : <KeyRound size={15} strokeWidth={1.85} />}
          {busy ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </section>
  )
}

function DeleteAccount({ links, onDeleteAccount }) {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [understood, setUnderstood] = useState(false)
  const [busy, setBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const ready = typed.trim() === 'DELETE' && understood && !busy
  const totalClicks = links.reduce((s, l) => s + l.clicks, 0)
  const close = () => {
    if (busy) return
    setOpen(false)
    setTyped('')
    setUnderstood(false)
    setDeleteError('')
  }

  return (
    <section className="card settings danger-card">
      <h2>Delete account</h2>
      <p className="muted settings-intro">
        This permanently deletes your account, all {links.length} short links, and {totalClicks} recorded clicks.
        Short links stop working immediately and cannot be recovered.
      </p>
      <p className="muted small">Export your links from Preferences first if you want a backup.</p>
      <button type="button" className="btn-danger" onClick={() => setOpen(true)}>
        <Trash2 size={15} strokeWidth={1.85} /> Delete my account
      </button>

      {open && (
        <div className="overlay css-fade-in" onClick={close}>
          <div className="share-modal delete-modal css-fade-up" role="alertdialog" aria-modal="true" aria-labelledby="delete-title"
            onClick={e => e.stopPropagation()}>
            <div className="card-head">
              <h2 id="delete-title"><TriangleAlert size={18} strokeWidth={1.9} className="danger-icon" /> Delete account?</h2>
              <button type="button" className="icon-btn" aria-label="Cancel" onClick={close} autoFocus><X size={17} strokeWidth={1.85} /></button>
            </div>
            <p className="muted small">
              {links.length} links and all click history will be permanently erased. Type <strong>DELETE</strong> to confirm.
            </p>
            <label className="form-label">Type DELETE to confirm
              <span className="field"><input value={typed} onChange={e => setTyped(e.target.value)} placeholder="DELETE" autoComplete="off" /></span>
            </label>
            {deleteError && <p className="error" role="alert">{deleteError}</p>}
            <label className="check delete-check">
              <input type="checkbox" checked={understood} onChange={e => setUnderstood(e.target.checked)} />
              I understand this cannot be undone
            </label>
            <div className="delete-actions">
              <button type="button" className="btn-ghost" disabled={busy} onClick={close}>Cancel</button>
              <button
                type="button"
                className="btn-danger"
                disabled={!ready}
                onClick={async () => {
                  setBusy(true)
                  setDeleteError('')
                  try { await onDeleteAccount(); close() }
                  catch (err) { setDeleteError(err.message); setBusy(false) }
                }}
              >
                {busy ? <Spinner size={15} label="Deleting" /> : <Trash2 size={15} strokeWidth={1.85} />}
                {busy ? 'Deleting…' : 'Permanently delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export { SettingsPage }
