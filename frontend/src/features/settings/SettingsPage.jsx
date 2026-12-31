import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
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
} from 'lucide-react'
import { exportLinksCsv, timeAgo } from '../../lib/format.js'
import { DotsLoader } from '../../components/Loaders.jsx'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Checkbox, RadioGroup, Switch } from '../../components/ui/Controls.jsx'
import { ConfirmDialog } from '../../components/ui/Dialog.jsx'
import { FormField, Input } from '../../components/ui/Field.jsx'
import { useGsapScope } from '../../lib/gsap.js'
import { changePasswordSchema, profileSchema } from '../../lib/validation.js'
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
  const [profileError, setProfileError] = useState('')
  const [profileDone, setProfileDone] = useState(false)
  const [tracking, setTracking] = useState(user?.preferences?.tracking ?? true)
  const [preview, setPreview] = useState(user?.preferences?.preview ?? false)
  const [sessions, setSessions] = useState([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [sessionsError, setSessionsError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name || '', email: user?.email || '' },
  })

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

  const onSaveProfile = async values => {
    setProfileDone(false)
    setProfileError('')
    try {
      const { user: updated } = await api.updateProfile(values.name.trim(), values.email.trim())
      setUser(updated)
      setProfileDone(true)
      setToast('Profile saved')
    } catch (err) {
      setProfileError(err.message)
      setToast(err.message, 'error')
    }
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
      setToast(err.message, 'error')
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
          <Button variant="ghost" className="settings-logout-btn" onClick={onLogout}>
            <LogOut size={15} strokeWidth={1.85} /> Log out
          </Button>
        )}
      </div>

      <div ref={panelRef} key={section}>
        {section === 'profile' && (
          <section className="card settings">
            <h2>Profile</h2>
            <p className="muted small settings-intro">Update how your name and account email appear in your workspace.</p>
            <form onSubmit={handleSubmit(onSaveProfile)} noValidate>
              <FormField label="Display name" error={errors.name?.message}>
                <Input icon={UserRound} error={errors.name?.message} {...register('name')} />
              </FormField>
              <FormField label="Email address" error={errors.email?.message}>
                <Input icon={Mail} type="email" error={errors.email?.message} {...register('email')} />
              </FormField>
              {profileError && <p className="error" role="alert">{profileError}</p>}
              {profileDone && <p className="success" role="status"><Check size={15} strokeWidth={2.2} /> Profile saved.</p>}
              <Button variant="primary" className="settings-save" type="submit" loading={isSubmitting}>
                {isSubmitting ? 'Saving…' : 'Save changes'}
              </Button>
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
                      <Badge variant="success">Current</Badge>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          try {
                            await api.revokeSession(s.id)
                            setSessions(prev => prev.filter(x => x.id !== s.id))
                            setToast('Session signed out')
                          } catch (err) { setToast(err.message, 'error') }
                        }}
                      >
                        Sign out
                      </Button>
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
                    } catch (err) { setToast(err.message, 'error') }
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
                <Switch checked={v} onChange={set} label={t} />
              </div>
            ))}

            <div className="toggle-row">
              <div>
                <strong>Theme</strong>
                <p className="muted small">Saved on this browser</p>
              </div>
              <RadioGroup
                value={theme}
                onChange={setTheme}
                options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
                ariaLabel="Theme"
              />
            </div>

            {setDefaultRange && (
              <div className="toggle-row">
                <div>
                  <strong>Default analytics range</strong>
                  <p className="muted small">Initial window on Home and Analytics</p>
                </div>
                <RadioGroup
                  value={defaultRange}
                  onChange={r => { setDefaultRange(r); setToast(`Default range set to ${r}`) }}
                  options={[{ value: '7D', label: '7D' }, { value: '14D', label: '14D' }, { value: '30D', label: '30D' }]}
                  ariaLabel="Default analytics range"
                />
              </div>
            )}

            <div className="settings-block">
              <h3><Download size={16} strokeWidth={1.85} /> Export your data</h3>
              <p className="muted small">Download all {links.length} links with click counts as a CSV file.</p>
              <Button variant="ghost" onClick={() => { exportLinksCsv(links); setToast('shortly-links.csv downloaded') }}>
                <Download size={15} strokeWidth={1.85} /> Export links (CSV)
              </Button>
            </div>
          </section>
        )}

        {section === 'danger' && <DeleteAccount links={links} onDeleteAccount={onDeleteAccount} />}
      </div>
    </div>
  )
}

function ChangePassword({ setToast }) {
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNext, setShowNext] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [serverError, setServerError] = useState('')
  const [done, setDone] = useState(false)

  const {
    register,
    watch,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  const nextVal = watch('newPassword') || ''
  const strength = !nextVal ? 0 : [nextVal.length >= 8, /[A-Z]/.test(nextVal), /\d/.test(nextVal), /[^A-Za-z0-9]/.test(nextVal)].filter(Boolean).length
  const strengthLabel = ['', 'Weak', 'Okay', 'Good', 'Strong'][strength]

  const onSubmit = async values => {
    setDone(false)
    setServerError('')
    try {
      await api.changePassword(values.currentPassword, values.newPassword)
      reset({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setDone(true)
      setToast('Password changed. Other devices have been signed out.')
    } catch (err) {
      setServerError(err.message)
      setToast(err.message, 'error')
    }
  }

  return (
    <section className="card settings">
      <h2>Change password</h2>
      <p className="muted small settings-intro">Use at least 8 characters. Updating your password signs out other devices automatically.</p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField label="Current password" error={errors.currentPassword?.message}>
          <Input
            icon={Lock}
            type={showCurrent ? 'text' : 'password'}
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            suffix={(
              <button type="button" className="eye" aria-label={showCurrent ? 'Hide current password' : 'Show current password'} onClick={() => setShowCurrent(v => !v)}>
                {showCurrent ? <EyeOff size={17} strokeWidth={1.85} /> : <Eye size={17} strokeWidth={1.85} />}
              </button>
            )}
            {...register('currentPassword')}
          />
        </FormField>

        <FormField
          label="New password"
          error={errors.newPassword?.message}
          hint={nextVal ? (
            <span className="strength">
              <span className="strength-track"><span style={{ width: `${strength * 25}%` }} data-level={strength} /></span>
              {strengthLabel}
            </span>
          ) : null}
        >
          <Input
            icon={Lock}
            type={showNext ? 'text' : 'password'}
            autoComplete="new-password"
            error={errors.newPassword?.message}
            suffix={(
              <button type="button" className="eye" aria-label={showNext ? 'Hide new password' : 'Show new password'} onClick={() => setShowNext(v => !v)}>
                {showNext ? <EyeOff size={17} strokeWidth={1.85} /> : <Eye size={17} strokeWidth={1.85} />}
              </button>
            )}
            {...register('newPassword')}
          />
        </FormField>

        <FormField label="Confirm new password" error={errors.confirmPassword?.message}>
          <Input
            icon={Lock}
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            suffix={(
              <button type="button" className="eye" aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'} onClick={() => setShowConfirm(v => !v)}>
                {showConfirm ? <EyeOff size={17} strokeWidth={1.85} /> : <Eye size={17} strokeWidth={1.85} />}
              </button>
            )}
            {...register('confirmPassword')}
          />
        </FormField>

        {serverError && <p className="error" role="alert">{serverError}</p>}
        {done && <p className="success" role="status"><Check size={15} strokeWidth={2.2} /> Password updated successfully.</p>}
        <Button variant="primary" className="settings-save" type="submit" loading={isSubmitting}>
          {!isSubmitting && <KeyRound size={15} strokeWidth={1.85} />}
          {isSubmitting ? 'Updating…' : 'Update password'}
        </Button>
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
      <Button variant="danger" onClick={() => setOpen(true)}>
        <Trash2 size={15} strokeWidth={1.85} /> Delete my account
      </Button>

      <ConfirmDialog
        open={open}
        onClose={close}
        onConfirm={async () => {
          setBusy(true)
          setDeleteError('')
          try { await onDeleteAccount(); close() }
          catch (err) { setDeleteError(err.message); setBusy(false) }
        }}
        title="Delete account?"
        description={`${links.length} links and all click history will be permanently erased. Type DELETE to confirm.`}
        confirmLabel={busy ? 'Deleting…' : 'Permanently delete'}
        busy={busy}
        disabled={!ready}
        error={deleteError}
      >
        <FormField label="Type DELETE to confirm">
          <Input value={typed} onChange={e => setTyped(e.target.value)} placeholder="DELETE" autoComplete="off" />
        </FormField>
        <Checkbox checked={understood} onChange={setUnderstood} label="I understand this cannot be undone" className="delete-check" />
      </ConfirmDialog>
    </section>
  )
}

export { SettingsPage }
