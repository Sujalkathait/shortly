import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Moon, Sun, UserPlus, X } from 'lucide-react'
import { Logo } from '../../components/Logo.jsx'
import { Spinner } from '../../components/Loaders.jsx'
import { fadeUp } from '../../lib/ui.js'
import { api } from '../../services/api.js'

const REPO_URL = 'https://github.com/Sujalkathait/shortly'

function AuthPage({ theme, setTheme, onAuth }) {
  const [mode, setMode] = useState('login')
  const [showPw, setShowPw] = useState(false)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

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
    <motion.main id="main-content" tabIndex={-1} className="auth-page" {...fadeUp} transition={{ duration: .35 }}>
      <header className="auth-top">
        <div className="auth-brand"><Logo /><span className="auth-tag">Short links &amp; click analytics</span></div>
        <div className="auth-top-actions">
          <button className="icon-btn" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          {mode === 'login' ? (
            <button className="btn-outline" onClick={() => switchMode('signup')}><UserPlus size={16} /> Sign Up</button>
          ) : (
            <button className="btn-outline" onClick={() => switchMode('login')}><ArrowLeft size={16} /> Back to Login</button>
          )}
        </div>
      </header>

      <div className="auth-grid">
        <section className="hero">
          <motion.div initial="initial" animate="animate" variants={{ animate: { transition: { staggerChildren: .07 } } }}>
            <motion.p variants={fadeUp} className="hero-eyebrow">Shortly</motion.p>
            <motion.h1 variants={fadeUp} className="hero-title">Short links you can actually track.</motion.h1>
            <motion.p variants={fadeUp} className="hero-copy">
              Paste a long URL, create a clean link like <span className="mono hero-code">/my-link</span>,
              and track real clicks by browser, device, referrer, and time.
            </motion.p>
            <motion.ul variants={fadeUp} className="hero-facts">
              <li><strong>Custom aliases</strong><span>Pick memorable links instead of random codes</span></li>
              <li><strong>Real click analytics</strong><span>Trends, browsers, operating systems, and referrers</span></li>
              <li><strong>Private by default</strong><span>Salted password hashing and revocable sessions</span></li>
            </motion.ul>
          </motion.div>
        </section>

        <motion.section className="auth-card" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45, delay: .12 }} aria-label="Authentication">
          {mode !== 'login' ? (
            <div className="auth-card-nav">
              <button type="button" className="back-btn" onClick={() => switchMode('login')}>
                <ArrowLeft size={16} /> Back to Login
              </button>
              <button type="button" className="icon-btn" aria-label="Exit to Login" title="Exit to Login" onClick={() => switchMode('login')}>
                <X size={18} />
              </button>
            </div>
          ) : (
            <div className="auth-tabs" role="tablist" aria-label="Login or sign up">
              {[['login', Lock, 'Login'], ['signup', UserPlus, 'Sign Up']].map(([m, Icon, label]) => (
                <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? 'tab active' : 'tab'} onClick={() => switchMode(m)}>
                  {mode === m && <motion.span className="tab-pill" layoutId="auth-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="tab-label"><Icon size={16} /> {label}</span>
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
              <label className="field"><span className="sr-only">Full name</span>
                <UserPlus size={18} /><input value={name} onChange={e => setName(e.target.value)} placeholder="Full Name" autoComplete="name" autoFocus />
              </label>
            )}
            <label className="field"><span className="sr-only">Email address</span>
              <Mail size={18} /><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email Address" autoComplete="email" autoFocus={mode !== 'signup'} />
            </label>
            {mode !== 'forgot' && (
              <label className="field"><span className="sr-only">Password</span>
                <Lock size={18} />
                <input type={showPw ? 'text' : 'password'} value={pw} onChange={e => setPw(e.target.value)} placeholder="Password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                <button type="button" className="eye" aria-label={showPw ? 'Hide password' : 'Show password'} onClick={() => setShowPw(!showPw)}>
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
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
            <motion.button className="btn-primary big" whileTap={{ scale: .985 }} type="submit" disabled={busy}>
              {busy ? <Spinner size={16} label="Submitting" /> : <ArrowRight size={18} />}
              {busy ? 'Please wait…' : mode === 'login' ? 'Login' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
            </motion.button>
          </form>

          <p className="muted center small" style={{ marginTop: '1.25rem' }}>
            {mode === 'login' ? (
              <>Don&apos;t have an account? <button type="button" className="link-btn strong" onClick={() => switchMode('signup')}>Sign Up →</button></>
            ) : (
              <>Already have an account? <button type="button" className="link-btn strong" onClick={() => switchMode('login')}>Back to Login</button></>
            )}
          </p>
        </motion.section>
      </div>

      <footer className="auth-footer">
        <span className="muted small">
          Made by <strong>Sujal Kathait</strong> ·{' '}
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="link-btn">GitHub</a>
        </span>
      </footer>
    </motion.main>
  )
}

export { AuthPage }
