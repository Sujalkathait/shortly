import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Check, Copy, Eye, EyeOff, Lock, Mail, Settings, Trash2, Webhook, X, Download, KeyRound, MonitorSmartphone, TriangleAlert, UserRound } from 'lucide-react'
import { timeAgo, exportLinksCsv } from '../../lib/format.js'
import { DotsLoader, Spinner } from '../../components/Loaders.jsx'
import { fadeUp } from '../../lib/ui.js'
import { api } from '../../services/api.js'

function SettingsPage({ setToast, theme, setTheme, defaultRange = '7D', setDefaultRange, links, user, setUser, section, setSection, onDeleteAccount, goBack }) {
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [tracking, setTracking] = useState(user?.preferences?.tracking ?? true)
  const [preview, setPreview] = useState(user?.preferences?.preview ?? false)
  const [sessions, setSessions] = useState([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  useEffect(() => {
    api.sessions()
      .then(({ sessions: rows }) => setSessions(rows.map(r => ({
        id: r.id, device: r.device, current: r.current,
        where: r.current ? 'This device' : 'Signed in',
        when: r.current ? 'Active now' : timeAgo(r.last_seen_at),
      }))))
      .catch(() => {})
      .finally(() => setSessionsLoading(false))
  }, [])
  const saveProfile = async e => {
    e.preventDefault()
    try {
      const { user: updated } = await api.updateProfile(name, email)
      setUser(updated); setToast('Profile saved')
    } catch (err) { setToast(err.message) }
  }
  const savePref = async (key, value, setter) => {
    setter(value)
    try {
      const { preferences } = await api.preferences({ [key]: value })
      setUser(u => u ? { ...u, preferences } : u)
    } catch (err) { setToast(err.message) }
  }
  const sections = [
    ['profile', UserRound, 'Profile'], ['password', KeyRound, 'Password'],
    ['webhooks', Webhook, 'Webhooks'], ['preferences', Settings, 'Preferences'],
    ['danger', TriangleAlert, 'Delete account'],
  ]
  return (
    <div className="settings-layout">
      <div>
        <button type="button" className="back-btn" onClick={goBack} style={{ marginBottom: '.8rem' }}>
          <ArrowLeft size={16} /> Back
        </button>
        <h1 className="page-title">Settings</h1>
        <p className="muted settings-sub">{user?.email || ''}</p>
        <nav className="settings-nav" aria-label="Settings sections">
          {sections.map(([id, Icon, label]) => (
            <button key={id} className={`${section === id ? 'active' : ''} ${id === 'danger' ? 'danger-link' : ''}`}
              aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)}>
              <Icon size={16} /> {label}
            </button>
          ))}
        </nav>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={section} {...fadeUp} transition={{ duration: .22 }}>
          {section === 'profile' && (
            <section className="card settings">
              <h2>Profile</h2>
              <form onSubmit={saveProfile}>
                <label className="form-label">Display name<span className="field"><input value={name} onChange={e => setName(e.target.value)} /></span></label>
                <label className="form-label">Email<span className="field"><Mail size={16} /><input type="email" value={email} onChange={e => setEmail(e.target.value)} /></span></label>
                <button className="btn-primary settings-save" type="submit">Save changes</button>
              </form>
              <div className="settings-block">
                <h3><MonitorSmartphone size={16} /> Active sessions</h3>
                {sessionsLoading ? <p className="muted small">Loading <DotsLoader label="" /></p>
                  : sessions.length === 0 ? <p className="muted small">No active sessions found.</p>
                  : sessions.map(s => (
                  <div key={s.id} className="session-row">
                    <div><strong>{s.device}</strong><p className="muted small">{s.where} · {s.when}</p></div>
                    {s.current
                      ? <span className="badge">Current</span>
                      : <button className="btn-ghost small-btn" onClick={async () => {
                        try { await api.revokeSession(s.id); setSessions(sessions.filter(x => x.id !== s.id)); setToast('Session signed out') }
                        catch (err) { setToast(err.message) }
                      }}>Sign out</button>}
                  </div>
                ))}
                {sessions.length > 1 && (
                  <button className="link-btn" onClick={async () => {
                    try { await api.revokeOtherSessions(); setSessions(sessions.filter(s => s.current)); setToast('Signed out of all other devices') }
                    catch (err) { setToast(err.message) }
                  }}>
                    Sign out of all other devices
                  </button>
                )}
              </div>
            </section>
          )}

          {section === 'password' && <ChangePassword setToast={setToast} />}

          {section === 'webhooks' && <WebhooksPanel setToast={setToast} />}

          {section === 'preferences' && (
            <section className="card settings">
              <h2>Preferences</h2>
              {[['Click tracking', 'Record browser, device and time for every click', tracking, v => savePref('tracking', v, setTracking)],
                ['Public link preview', 'Show title and destination before redirecting', preview, v => savePref('preview', v, setPreview)]].map(([t, d, v, set]) => (
                <div key={t} className="toggle-row">
                  <div><strong>{t}</strong><p className="muted small">{d}</p></div>
                  <button type="button" role="switch" aria-checked={v} aria-label={t} className={`switch ${v ? 'on' : ''}`} onClick={() => set(!v)}>
                    <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
                  </button>
                </div>
              ))}
              <div className="toggle-row">
                <div><strong>Theme</strong><p className="muted small">Saved on this device</p></div>
                <div className="seg" role="group" aria-label="Theme">
                  <button type="button" className={theme === 'dark' ? 'active' : ''} onClick={() => setTheme('dark')}>Dark</button>
                  <button type="button" className={theme === 'light' ? 'active' : ''} onClick={() => setTheme('light')}>Light</button>
                </div>
              </div>
              {setDefaultRange && (
                <div className="toggle-row">
                  <div><strong>Default analytics range</strong><p className="muted small">Initial view on Dashboard and Analytics</p></div>
                  <div className="seg" role="group" aria-label="Default analytics range">
                    {['7D', '14D', '30D'].map(r => (
                      <button key={r} type="button" className={defaultRange === r ? 'active' : ''} onClick={() => { setDefaultRange(r); setToast(`Default range set to ${r}`) }}>{r}</button>
                    ))}
                  </div>
                </div>
              )}
              <div className="settings-block">
                <h3><Download size={16} /> Your data</h3>
                <p className="muted small">Download all {links.length} links with click counts as a CSV file.</p>
                <button className="btn-ghost" onClick={() => { exportLinksCsv(links); setToast('shortly-links.csv downloaded') }}>
                  <Download size={15} /> Export links (CSV)
                </button>
              </div>
            </section>
          )}

          {section === 'danger' && <DeleteAccount links={links} onDeleteAccount={onDeleteAccount} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function PasswordField({ label, value, onChange, autoComplete, hint }) {
  const [show, setShow] = useState(false)
  return (
    <label className="form-label">{label}
      <span className="field"><Lock size={16} />
        <input type={show ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} autoComplete={autoComplete} />
        <button type="button" className="eye" aria-label={show ? `Hide ${label}` : `Show ${label}`} onClick={() => setShow(!show)}>
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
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
  const strength = !next ? 0 : [next.length >= 8, /[A-Z]/.test(next), /\d/.test(next), /[^A-Za-z0-9]/.test(next)].filter(Boolean).length
  const strengthLabel = ['', 'Weak', 'Okay', 'Good', 'Strong'][strength]

  const submit = async e => {
    e.preventDefault(); setDone(false)
    if (current.length < 6) return setError('Enter your current password.')
    if (next.length < 8) return setError('New password must be at least 8 characters.')
    if (next === current) return setError('New password must be different from your current password.')
    if (next !== confirm) return setError('New password and confirmation do not match.')
    try { await api.changePassword(current, next) }
    catch (err) { return setError(err.message) }
    setError(''); setCurrent(''); setNext(''); setConfirm(''); setDone(true)
    setToast('Password changed. Other devices have been signed out.')
  }
  return (
    <section className="card settings">
      <h2>Change password</h2>
      <p className="muted small settings-intro">Use at least 8 characters. A mix of letters, numbers and symbols is stronger.</p>
      <form onSubmit={submit} noValidate>
        <PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PasswordField label="New password" value={next} onChange={setNext} autoComplete="new-password"
          hint={next && (
            <span className="strength"><span className="strength-track"><span style={{ width: `${strength * 25}%` }} data-level={strength} /></span>{strengthLabel}</span>
          )} />
        <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        {error && <p className="error" role="alert">{error}</p>}
        {done && <p className="success" role="status"><Check size={15} /> Password updated successfully.</p>}
        <button className="btn-primary settings-save" type="submit"><KeyRound size={15} /> Update password</button>
      </form>
    </section>
  )
}

function WebhooksPanel({ setToast }) {
  const [hooks, setHooks] = useState([])
  const [url, setUrl] = useState('')
  const [events, setEvents] = useState({ 'link.created': true, 'click.recorded': true })
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [secret, setSecret] = useState('')

  useEffect(() => {
    api.webhooks()
      .then(({ webhooks }) => setHooks(webhooks))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const submit = async e => {
    e.preventDefault()
    const selected = Object.entries(events).filter(([, on]) => on).map(([name]) => name)
    if (!url.trim()) return setError('Please enter your webhook URL (https://...).')
    if (!selected.length) return setError('Select at least one event to send.')
    setError('')
    setSecret('')
    setBusy(true)
    try {
      const { webhook, secret: newSecret } = await api.createWebhook({ url: url.trim(), events: selected })
      setHooks([webhook, ...hooks])
      setUrl('')
      setSecret(newSecret)
      setToast('Webhook added')
    } catch (err) { setError(err.message) }
    setBusy(false)
  }

  return (
    <section className="card settings">
      <h2>Webhooks</h2>
      <p className="muted small settings-intro">
        Instead of polling the API, add a webhook URL and Shortly will push signed JSON events
        (<code>X-Shortly-Signature</code>) when links are created or clicked.
      </p>
      <form onSubmit={submit} noValidate>
        <label className="form-label">Endpoint URL
          <span className="field"><Webhook size={16} />
            <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://your-server.com/webhook" inputMode="url" />
          </span>
        </label>
        <div className="auth-row" style={{ marginTop: '.9rem', justifyContent: 'flex-start', flexWrap: 'wrap' }}>
          {['link.created', 'click.recorded'].map(ev => (
            <label key={ev} className="check">
              <input
                type="checkbox"
                checked={events[ev]}
                onChange={e => setEvents(prev => ({ ...prev, [ev]: e.target.checked }))}
              />
              <span className="mono">{ev}</span>
            </label>
          ))}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {secret && (
          <div className="created-box" role="status">
            <p className="created-head"><Check size={16} /> Copy your signing secret (shown once)</p>
            <div className="created-row">
              <input readOnly value={secret} aria-label="Webhook signing secret" onFocus={e => e.target.select()} />
              <button type="button" className="btn-primary" onClick={async () => {
                try { await navigator.clipboard.writeText(secret) } catch { /* ignore */ }
                setToast('Signing secret copied')
              }}><Copy size={15} /> Copy</button>
            </div>
          </div>
        )}
        <button className="btn-primary settings-save" type="submit" disabled={busy}>
          {busy ? <Spinner size={15} label="Adding webhook" /> : <Webhook size={15} />} {busy ? 'Adding…' : 'Add webhook'}
        </button>
      </form>

      <div className="settings-block">
        <h3>Active webhooks</h3>
        {loading ? <p className="muted small">Loading <DotsLoader label="" /></p>
          : hooks.length === 0 ? <p className="muted small">No webhooks configured yet.</p>
            : hooks.map(h => (
              <div key={h.id} className="session-row">
                <div style={{ minWidth: 0 }}>
                  <strong className="mono" style={{ wordBreak: 'break-all' }}>{h.url}</strong>
                  <p className="muted small">{h.events.join(', ')}</p>
                </div>
                <button className="btn-ghost small-btn" onClick={async () => {
                  try {
                    await api.deleteWebhook(h.id)
                    setHooks(hooks.filter(x => x.id !== h.id))
                    setToast('Webhook deleted')
                  } catch (err) { setError(err.message) }
                }}><Trash2 size={14} /> Remove</button>
              </div>
            ))}
      </div>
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
        This permanently deletes your account, all {links.length} short links and their {totalClicks} clicks of
        analytics. Short links will stop working immediately. This cannot be undone.
      </p>
      <p className="muted small">Want a copy first? Export your links from Preferences before deleting.</p>
      <button className="btn-danger" onClick={() => setOpen(true)}><Trash2 size={15} /> Delete my account</button>

      <AnimatePresence>
        {open && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
            <motion.div className="share-modal delete-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title"
              initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
              transition={{ duration: .22 }} onClick={e => e.stopPropagation()}>
              <div className="card-head">
                <h2 id="delete-title"><TriangleAlert size={18} className="danger-icon" /> Delete account?</h2>
                <button className="icon-btn" aria-label="Cancel" onClick={close} autoFocus><X size={17} /></button>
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
                <button className="btn-ghost" disabled={busy} onClick={close}>Cancel</button>
                <button className="btn-danger" disabled={!ready} onClick={async () => {
                  setBusy(true)
                  setDeleteError('')
                  try { await onDeleteAccount(); close() }
                  catch (err) { setDeleteError(err.message); setBusy(false) }
                }}>
                  {busy ? <Spinner size={15} label="Deleting" /> : <Trash2 size={15} />} {busy ? 'Deleting…' : 'Permanently delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

export { SettingsPage }
