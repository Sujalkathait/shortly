import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Moon, Sun, UserPlus, X } from 'lucide-react'
import { LuGithub } from 'react-icons/lu'
import { Logo } from '../../components/Logo.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Checkbox } from '../../components/ui/Controls.jsx'
import { FormField, Input } from '../../components/ui/Field.jsx'
import { forgotSchema, loginSchema, signupSchema } from '../../lib/validation.js'
import { api } from '../../services/api.js'

const REPO_URL = 'https://github.com/Sujalkathait/shortly'

function AuthPage({ theme, setTheme, onAuth, initialMode = 'login', onBackHome }) {
  const [mode, setMode] = useState(initialMode)
  const [showPw, setShowPw] = useState(false)
  const [remember, setRemember] = useState(true)
  const [serverError, setServerError] = useState('')
  const [notice, setNotice] = useState('')

  const activeSchema = mode === 'signup' ? signupSchema : mode === 'forgot' ? forgotSchema : loginSchema

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(activeSchema),
    defaultValues: { name: '', email: '', password: '' },
  })

  useEffect(() => {
    setMode(initialMode)
    setServerError('')
    setNotice('')
    setShowPw(false)
    reset({ name: '', email: '', password: '' })
  }, [initialMode, reset])

  const switchMode = next => {
    setMode(next)
    setServerError('')
    setNotice('')
    setShowPw(false)
    reset({ name: '', email: '', password: '' })
  }

  const onSubmit = async values => {
    setServerError('')
    setNotice('')
    if (mode === 'forgot') {
      try {
        const res = await api.forgot(values.email)
        setNotice(res.message)
      } catch (err) {
        setServerError(err.message)
      }
      return
    }
    const err = await onAuth(mode, {
      name: values.name || '',
      email: values.email,
      password: values.password || '',
    })
    if (err) setServerError(err)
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
            <Button variant="ghost" onClick={onBackHome}>
              <ArrowLeft size={16} strokeWidth={1.85} /> Home
            </Button>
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
            <Button variant="outline" onClick={() => switchMode('login')}>
              <ArrowLeft size={16} strokeWidth={1.85} /> Back to Log in
            </Button>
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

        <motion.section
          className="auth-card"
          aria-label="Authentication"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
        >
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

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {mode === 'signup' && (
              <FormField label="Full Name" error={errors.name?.message}>
                <Input
                  icon={UserPlus}
                  placeholder="Your full name"
                  autoComplete="name"
                  error={errors.name?.message}
                  {...register('name')}
                />
              </FormField>
            )}

            <FormField label="Email Address" error={errors.email?.message}>
              <Input
                icon={Mail}
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                error={errors.email?.message}
                {...register('email')}
              />
            </FormField>

            {mode !== 'forgot' && (
              <FormField label="Password" error={errors.password?.message}>
                <Input
                  icon={Lock}
                  type={showPw ? 'text' : 'password'}
                  placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  error={errors.password?.message}
                  suffix={(
                    <button type="button" className="eye" aria-label={showPw ? 'Hide password' : 'Show password'} onClick={() => setShowPw(v => !v)}>
                      {showPw ? <EyeOff size={18} strokeWidth={1.85} /> : <Eye size={18} strokeWidth={1.85} />}
                    </button>
                  )}
                  {...register('password')}
                />
              </FormField>
            )}

            {serverError && <p className="error" role="alert">{serverError}</p>}
            {notice && <p className="success" role="status">{notice}</p>}

            {mode === 'login' && (
              <div className="auth-row">
                <Checkbox checked={remember} onChange={setRemember} label="Remember me" />
                <button type="button" className="link-btn" onClick={() => switchMode('forgot')}>Forgot password?</button>
              </div>
            )}

            <Button variant="primary" size="lg" type="submit" loading={isSubmitting}>
              {!isSubmitting && <ArrowRight size={17} strokeWidth={1.85} />}
              {isSubmitting ? 'Please wait…' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
            </Button>
          </form>

          <p className="muted center small" style={{ marginTop: '16px' }}>
            {mode === 'login' ? (
              <>Don&apos;t have an account? <button type="button" className="link-btn strong" onClick={() => switchMode('signup')}>Sign Up →</button></>
            ) : (
              <>Already have an account? <button type="button" className="link-btn strong" onClick={() => switchMode('login')}>Back to Log in</button></>
            )}
          </p>
        </motion.section>
      </div>

      <footer className="auth-footer">
        <span className="muted small">
          Made by <strong>Sujal Kathait</strong> ·{' '}
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="link-btn">
            <LuGithub size={14} style={{ marginRight: '5px' }} /> GitHub
          </a>
        </span>
      </footer>
    </main>
  )
}

export { AuthPage }
