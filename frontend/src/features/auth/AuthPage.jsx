import { useState } from 'react'
import { motion } from 'motion/react'
import { Eye, EyeOff, Lock, Mail, Sun, Moon, UserPlus, Zap, ArrowRight } from 'lucide-react'
import { Logo } from '../../components/Logo.jsx'
import { fadeUp } from '../../lib/ui.js'
import { api } from '../../services/api.js'

function AuthPage({ theme, setTheme, backend, onAuth }) {
  const [mode, setMode] = useState('login')
  const [showPw, setShowPw] = useState(false)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const [busy, setBusy] = useState(false)
  const submit = async e => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.')
    if (pw.length < (mode === 'signup' ? 8 : 6)) return setError(`Password must be at least ${mode === 'signup' ? 8 : 6} characters.`)
    if (mode === 'signup' && name.trim().length < 2) return setError('Enter your name.')
    setError(''); setBusy(true)
    const err = await onAuth(mode, { name, email, password: pw })
    setBusy(false)
    if (err) setError(err)
  }
  const demo = async () => { setBusy(true); const err = await onAuth('demo', {}); setBusy(false); if (err) setError(err) }
  const forgot = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter your email above, then tap Forgot password.')
    if (backend) { try { const r = await api.forgot(email); setError(r.message) } catch (e) { setError(e.message) } }
    else setError('Password reset link would be emailed to you.')
  }
  return (
    <motion.main id="main-content" tabIndex={-1} className="auth-page" {...fadeUp} transition={{ duration: .35 }}>
      <header className="auth-top">
        <div className="auth-brand"><Logo /><span className="auth-tag">Short Links. Easy Sharing.</span></div>
        <div className="auth-top-actions">
          <button className="icon-btn" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button className="btn-outline" onClick={() => setMode('signup')}><UserPlus size={16} /> Create Free Account</button>
        </div>
      </header>

      <div className="auth-grid">
        <section className="hero">
          <motion.div initial="initial" animate="animate" variants={{ animate: { transition: { staggerChildren: .07 } } }}>
            <motion.p variants={fadeUp} className="hero-eyebrow">Shortly · URL Shortener</motion.p>
            <motion.h1 variants={fadeUp} className="hero-title">Short links you can actually track.</motion.h1>
            <motion.p variants={fadeUp} className="hero-copy">
              Paste a long URL, get a clean short link like <span className="mono hero-code">/a1B2cD7</span>,
              then see who clicked it, from which browser, and when.
            </motion.p>
            <motion.ul variants={fadeUp} className="hero-facts">
              <li><strong>Custom aliases</strong><span>Use /my-link instead of a random code</span></li>
              <li><strong>Click history</strong><span>Browser, device and time for every click</span></li>
              <li><strong>No redirect ads</strong><span>Links go straight to the destination</span></li>
            </motion.ul>
            <motion.div variants={fadeUp} className="hero-sample" aria-hidden="true">
              <div className="hero-sample-head"><span>Recent links</span><span>Clicks</span></div>
              {[['Google', 'a1B2cD7', 8], ['YouTube', 'x9Y8zL2', 6], ['GitHub', 'mN7pQ4', 4]].map(([t, c, n]) => (
                <div key={c} className="hero-sample-row">
                  <span className="favicon">{t[0]}</span>
                  <span className="hero-sample-title">{t}<small className="mono">/{c}</small></span>
                  <strong>{n}</strong>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </section>

        <motion.section className="auth-card" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45, delay: .12 }} aria-label="Sign in">
          <div className="auth-tabs" role="tablist" aria-label="Login or sign up">
            {[['login', Lock, 'Login'], ['signup', UserPlus, 'Sign Up']].map(([m, Icon, label]) => (
              <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? 'tab active' : 'tab'} onClick={() => { setMode(m); setError('') }}>
                {mode === m && <motion.span className="tab-pill" layoutId="auth-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <span className="tab-label"><Icon size={16} /> {label}</span>
              </button>
            ))}
          </div>

          <h2>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
          <p className="muted center">{mode === 'login' ? 'Sign in to your Shortly account' : 'Start shortening links in seconds'}</p>

          <form onSubmit={submit} noValidate>
            {mode === 'signup' && (
              <label className="field"><span className="sr-only">Full name</span>
                <UserPlus size={18} /><input value={name} onChange={e => setName(e.target.value)} placeholder="Full Name" autoComplete="name" />
              </label>
            )}
            <label className="field"><span className="sr-only">Email address</span>
              <Mail size={18} /><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email Address" autoComplete="email" />
            </label>
            <label className="field"><span className="sr-only">Password</span>
              <Lock size={18} />
              <input type={showPw ? 'text' : 'password'} value={pw} onChange={e => setPw(e.target.value)} placeholder="Password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
              <button type="button" className="eye" aria-label={showPw ? 'Hide password' : 'Show password'} onClick={() => setShowPw(!showPw)}>
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="auth-row">
              <label className="check"><input type="checkbox" defaultChecked /> Remember me</label>
              <button type="button" className="link-btn" onClick={forgot}>Forgot password?</button>
            </div>
            <motion.button className="btn-primary big" whileTap={{ scale: .985 }} type="submit" disabled={busy}>
              <ArrowRight size={18} /> {busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create Account'}
            </motion.button>
          </form>

          <div className="or"><span>or</span></div>
          <motion.button className="btn-demo" whileTap={{ scale: .985 }} onClick={demo} disabled={busy}>
            <Zap size={17} className="zap" /> 1-Click Demo Login
          </motion.button>
          <p className="muted center small">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button className="link-btn strong" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
              {mode === 'login' ? 'Sign Up →' : 'Login →'}
            </button>
          </p>
        </motion.section>
      </div>
    </motion.main>
  )
}

export { AuthPage }
