import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Moon, Sun, UserPlus, X } from 'lucide-react'
import { Logo } from '../../components/Logo.jsx'
import { Spinner } from '../../components/Loaders.jsx'
import { api } from '../../services/api.js'

const REPO_URL = 'https://github.com/Sujalkathait/shortly'

function AuthPage({ theme, setTheme, onAuth, initialMode = 'login', onBackHome }) {
  const [mode, setMode] = useState(initialMode)
  const [showPw, setShowPw] = useState(false)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setMode(initialMode)
    setError('')
    setNotice('')
    setShowPw(false)
  }, [initialMode])

  const switchMode = next => {
    setMode(next)
    setError('')
    setNotice('')
    setShowPw(false)
  }

  const submit = async e => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.')
    if (mode === 'forgot') {
      setError('')
      setNotice('')
      setBusy(true)
      try {
        const r = await api.forgot(email)
        setNotice(r.message)
      } catch (err) { setError(err.message) }
      setBusy(false)
      return
    }
    if (pw.length < (mode === 'signup' ? 8 : 6)) return setError(`Password must be at least ${mode === 'signup' ? 8 : 6} characters.`)
    if (mode === 'signup' && name.trim().length < 2) return setError('Enter your name.')
    setError('')
    setNotice('')
    setBusy(true)
    const err = await onAuth(mode, { name, email, password: pw })
    setBusy(false)
    if (err) setError(err)
  }

  return (
    <main id="main-content" tabIndex={-1} className="auth-page css-fade-in">
      <header className="auth-top">
        <div className="auth-brand">
          {onBackHome ? (
            <button type="button" className="lp-logo-link" onClick={onBackHome} aria-label="Back to landing page">
              <Logo />
            </button>
          ) : (
            <Logo />
          )}
          <span className="auth-tag">Short links &amp; click analytics</span>
        </div>
        <div className="auth-top-actions">
          {onBackHome && (
            <button type="button" className="btn-ghost" onClick={onBackHome}>
              <ArrowLeft size={16} strokeWidth={1.85} /> Home
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun size={18} strokeWidth={1.85} /> : <Moon size={18} strokeWidth={1.85} />}
          </button>
          {mode !== 'login' && (
            <button type="button" className="btn-outline" onClick={() => switchMode('login')}>
              <ArrowLeft size={16} strokeWidth={1.85} /> Back to Log in
            </button>
          )}
        </div>
      </header>

      <div className="auth-grid">
        <section className="hero">
          <p className="hero-eyebrow">Shortly</p>
          <h1 className="hero-title">Short links you can actually track.</h1>
          <p className="hero-copy">
            Paste a long URL, create a clean link like <span className="mono hero-code">/my-link</span>,
            and track real clicks by browser, device, referrer, and time.
          </p>
          <ul className="hero-facts">
            <li><strong>Custom aliases</strong><span>Pick memorable links instead of random codes</span></li>
            <li><strong>Real click analytics</strong><span>Trends, browsers, operating systems, and referrers</span></li>
            <li><strong>Private by default</strong><span>Industry-standard encryption and secure session controls</span></li>
          </ul>
        </section>

        <section className="auth-card css-fade-up" aria-label="Authentication">
          {mode !== 'login' ? (
            <div className="auth-card-nav">
              <button type="button" className="back-btn" onClick={() => switchMode('login')}>
                <ArrowLeft size={16} strokeWidth={1.85} /> Back to Log in
              </button>
              <button type="button" className="icon-btn" aria-label="Exit to Log in" title="Exit to Log in" onClick={() => switchMode('login')}>
                <X size={18} strokeWidth={1.85} />
              </button>
            </div>
          ) : (
            <div className="auth-tabs" role="tablist" aria-label="Log in or sign up">
              {[['login', Lock, 'Log in'], ['signup', UserPlus, 'Sign Up']].map(([m, Icon, label]) => (
                <button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? 'tab active' : 'tab'} onClick={() => switchMode(m)}>
                  {mode === m && <span className="tab-pill" aria-hidden="true" />}
                  <span className="tab-label"><Icon size={16} strokeWidth={1.85} /> {label}</span>
                </button>
              ))}
            </div>
          )}

          <h2>{mode === 'login' ? 'Welcome Back' : mode === 'signup' ? 'Create Account' : 'Reset Password'}</h2>
          <p className="muted center">
            {mode === 'login'
              ? 'Sign in to your Shortly account'
              : mode === 'signup'
                ? 'Start shortening and tracking links'
                : 'Enter your account email to request a reset link'}
          </p>

          <form onSubmit={submit} noValidate>
            {mode === 'signup' && (
              <label className="form-label">Full Name
                <span className="field">
                  <UserPlus size={18} strokeWidth={1.85} />
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" autoComplete="name" autoFocus />
                </span>
              </label>
            )}
            <label className="form-label">Email Address
              <span className="field">
                <Mail size={18} strokeWidth={1.85} />
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" autoFocus={mode !== 'signup'} />
              </span>
            </label>
            {mode !== 'forgot' && (
              <label className="form-label">Password
                <span className="field">
                  <Lock size={18} strokeWidth={1.85} />
                  <input type={showPw ? 'text' : 'password'} value={pw} onChange={e => setPw(e.target.value)} placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                  <button type="button" className="eye" aria-label={showPw ? 'Hide password' : 'Show password'} onClick={() => setShowPw(!showPw)}>
                    {showPw ? <EyeOff size={18} strokeWidth={1.85} /> : <Eye size={18} strokeWidth={1.85} />}
                  </button>
                </span>
              </label>
            )}
            {error && <p className="error" role="alert">{error}</p>}
            {notice && <p className="success" role="status">{notice}</p>}
            {mode === 'login' && (
              <div className="auth-row">
                <label className="check"><input type="checkbox" defaultChecked /> Remember me</label>
                <button type="button" className="link-btn" onClick={() => switchMode('forgot')}>Forgot password?</button>
              </div>
            )}
            <button className="btn-primary big" type="submit" disabled={busy}>
              {busy ? <Spinner size={16} label="Submitting" /> : <ArrowRight size={18} strokeWidth={1.85} />}
              {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
            </button>
          </form>

          <p className="muted center small" style={{ marginTop: '1.25rem' }}>
            {mode === 'login' ? (
              <>Don&apos;t have an account? <button type="button" className="link-btn strong" onClick={() => switchMode('signup')}>Sign Up →</button></>
            ) : (
              <>Already have an account? <button type="button" className="link-btn strong" onClick={() => switchMode('login')}>Back to Log in</button></>
            )}
          </p>
        </section>
      </div>

      <footer className="auth-footer">
        <span className="muted small">
          Made by <strong>Sujal Kathait</strong> ·{' '}
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="link-btn">GitHub</a>
        </span>
      </footer>
    </main>
  )
}

export { AuthPage }
