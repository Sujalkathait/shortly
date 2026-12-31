import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  Code2,
  Download,
  Eye,
  Link2,
  Lock,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react'
import { LuGithub } from 'react-icons/lu'
import { Logo } from '../../components/Logo.jsx'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'

const REPO_URL = 'https://github.com/Sujalkathait/shortly'

const PROBLEM_ITEMS = [
  {
    title: 'Long URLs break trust and readability',
    copy: 'Tracking parameters and deep nested paths wrap awkwardly in emails, bios, slides, and messages.',
  },
  {
    title: 'Noisy dashboards bury simple answers',
    copy: 'Most link tools clutter the screen with vanity badges or upsells instead of showing real click sources clearly.',
  },
  {
    title: 'Little control over privacy and sessions',
    copy: 'Standard shorteners rarely let you disable click logging, add a safety preview screen, or revoke signed-in devices.',
  },
]

const FEATURES = [
  {
    icon: Link2,
    title: 'Custom aliases & fast redirects',
    copy: 'Generate 7-character codes automatically or pick custom 3–24 character aliases like /my-link with instant 302 redirects.',
  },
  {
    icon: BarChart3,
    title: 'Real click analytics',
    copy: 'Inspect 7, 14, and 30-day trends, period growth, hour-of-day peaks, browsers, operating systems, and referrers.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy & safety toggles',
    copy: 'Pause click tracking anytime, enable a pre-redirect preview screen, and block unsafe URLs such as localhost or javascript: links.',
  },
  {
    icon: Lock,
    title: 'Session history & account security',
    copy: 'Salted scrypt password hashing, SHA-256 hashed session tokens, active device visibility, and one-click sign out on other devices.',
  },
  {
    icon: Download,
    title: 'CSV export & bulk import',
    copy: 'Download all link titles, short URLs, destinations, labels, and click counts anytime, or import URLs cleanly from a CSV file.',
  },
  {
    icon: Code2,
    title: 'REST API & webhooks',
    copy: 'Backed by a modular REST API (/api/*) and HMAC-signed link.created and click.recorded webhook notifications.',
  },
]

const STEPS = [
  {
    num: '01',
    title: 'Paste URL & customize',
    copy: 'Enter any valid http:// or https:// address, choose an optional custom alias, and tag it with a private label.',
  },
  {
    num: '02',
    title: 'Share on your own domain',
    copy: 'Copy your clean short link. Server-side proxy routes resolve redirects without exposing the backend API origin.',
  },
  {
    num: '03',
    title: 'Track & manage in real time',
    copy: 'Monitor real visits on your dashboard, filter and sort your links, or delete any link to stop redirects immediately.',
  },
]

const USE_CASES = [
  {
    tag: 'Portfolios & CVs',
    title: 'Share clean links in resumes and bios',
    copy: 'Replace sprawling project or repository links with readable paths like /portfolio and see which browsers and referrers visit.',
  },
  {
    tag: 'Launches & Updates',
    title: 'Measure announcement reach honestly',
    copy: 'Compare traffic from social posts, GitHub, newsletters, and direct opens across 7, 14, or 30-day windows.',
  },
  {
    tag: 'Slides & Docs',
    title: 'Readable URLs with optional preview',
    copy: 'Turn long reference documents into memorable short links for decks or workshops, and turn on link preview so visitors verify the destination.',
  },
  {
    tag: 'Developers',
    title: 'API-backed link management',
    copy: 'Use the REST API and webhooks over HTTP, backed by Neon Postgres and optional Upstash Redis redirect caching.',
  },
]

const FAQS = [
  {
    q: 'Are there paid tiers or Pro limits?',
    a: 'No. Shortly has no hidden Pro plan or paywall. You can create a free account on the hosted app or run the full stack yourself with Neon Postgres and Upstash Redis.',
  },
  {
    q: 'What rules apply to custom aliases?',
    a: 'Aliases can be 3 to 24 characters using letters, numbers, hyphens (-), and underscores (_). Reserved routes like api, login, signup, and settings are protected so links never collide.',
  },
  {
    q: 'Does Shortly track clicks if I want privacy?',
    a: 'Click tracking is controlled in Settings → Preferences. If you turn Click tracking off, redirects still work normally without recording new click rows. You can also turn on Public link preview to show the destination before redirecting.',
  },
  {
    q: 'How are passwords and sessions secured?',
    a: 'Passwords are hashed with salted scrypt and verified with timing-safe comparison. Session tokens are stored only as SHA-256 hashes, allowing instant sign-out for individual devices from Settings.',
  },
  {
    q: 'Can I export or delete my data anytime?',
    a: 'Yes. You can export all links and click totals as a CSV file from Preferences or the profile menu, delete individual links at any time, or permanently delete your entire account.',
  },
]

function LandingPage({ theme, setTheme, onOpenAuth }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const openAuth = mode => {
    setMobileNavOpen(false)
    onOpenAuth(mode)
  }

  return (
    <div className="lp-wrap">
      <header className="lp-nav-wrap">
        <div className="lp-container lp-nav">
          <a href="#top" className="lp-logo-link" aria-label="Shortly home">
            <Logo />
          </a>

          <nav className="lp-nav-links" aria-label="Landing navigation">
            <a href="#problem">Problem</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#use-cases">Use cases</a>
            <a href="#faq">FAQ</a>
          </nav>

          <div className="lp-nav-actions">
            <button
              type="button"
              className="icon-btn"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun size={18} strokeWidth={1.85} /> : <Moon size={18} strokeWidth={1.85} />}
            </button>
            <Button variant="ghost" onClick={() => openAuth('login')}>
              Log in
            </Button>
            <Button variant="primary" onClick={() => openAuth('signup')}>
              Get started
            </Button>
          </div>

          <div className="lp-nav-mobile-controls">
            <button
              type="button"
              className="icon-btn"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun size={18} strokeWidth={1.85} /> : <Moon size={18} strokeWidth={1.85} />}
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(v => !v)}
            >
              {mobileNavOpen ? <X size={20} strokeWidth={1.85} /> : <Menu size={20} strokeWidth={1.85} />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="lp-mobile-drawer" role="region" aria-label="Mobile menu">
            <a href="#problem" onClick={() => setMobileNavOpen(false)}>Problem</a>
            <a href="#features" onClick={() => setMobileNavOpen(false)}>Features</a>
            <a href="#how-it-works" onClick={() => setMobileNavOpen(false)}>How it works</a>
            <a href="#use-cases" onClick={() => setMobileNavOpen(false)}>Use cases</a>
            <a href="#faq" onClick={() => setMobileNavOpen(false)}>FAQ</a>
            <div className="lp-mobile-drawer-btns">
              <Button variant="ghost" onClick={() => openAuth('login')}>Log in</Button>
              <Button variant="primary" onClick={() => openAuth('signup')}>Get started</Button>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" tabIndex={-1}>
        <section id="top" className="lp-hero">
          <div className="lp-container lp-hero-grid">
            <motion.div
              className="lp-hero-copy"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28 }}
            >
              <p className="lp-eyebrow">URL Shortener &amp; Click Analytics</p>
              <h1 className="lp-hero-title">Short links with clear analytics, zero clutter.</h1>
              <p className="lp-hero-sub">
                Create clean custom aliases like <span className="mono lp-inline-code">/my-link</span>, track real clicks by browser, device, and referrer, and stay in control of privacy and active sessions.
              </p>
              <div className="lp-hero-ctas">
                <Button variant="primary" onClick={() => openAuth('signup')}>
                  Create free account <ArrowRight size={16} strokeWidth={2} />
                </Button>
                <a href="#how-it-works" className="btn-ghost">
                  See how it works
                </a>
              </div>
              <ul className="lp-hero-checks">
                <li><Check size={16} strokeWidth={2.2} /> Starts clean with real data (no seeded fake stats)</li>
                <li><Check size={16} strokeWidth={2.2} /> Optional click tracking &amp; destination preview page</li>
                <li><Check size={16} strokeWidth={2.2} /> Instant CSV export &amp; device session controls</li>
              </ul>
            </motion.div>

            <motion.aside
              className="lp-preview-shell"
              aria-label="Sample dashboard preview"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.05 }}
            >
              <div className="lp-preview-bar">
                <div className="lp-preview-title">
                  <Logo size={17} />
                  <span>Home</span>
                </div>
                <Badge variant="amber">Sample preview</Badge>
              </div>

              <div className="lp-preview-body">
                <div className="lp-preview-kpis">
                  <div className="lp-preview-kpi">
                    <span className="muted small">Total Links</span>
                    <strong>4</strong>
                  </div>
                  <div className="lp-preview-kpi">
                    <span className="muted small">Clicks (7D)</span>
                    <strong>128</strong>
                  </div>
                  <div className="lp-preview-kpi">
                    <span className="muted small">Top Link</span>
                    <strong>/release</strong>
                  </div>
                </div>

                <div className="lp-preview-chart-card">
                  <div className="lp-preview-chart-head">
                    <span>Click trend · 7D</span>
                    <span className="lp-preview-domain">/release → docs</span>
                  </div>
                  <svg viewBox="0 0 320 72" className="lp-preview-svg" aria-hidden="true">
                    <line x1="8" y1="16" x2="312" y2="16" className="grid-line" />
                    <line x1="8" y1="40" x2="312" y2="40" className="grid-line" />
                    <line x1="8" y1="64" x2="312" y2="64" className="grid-line" />
                    <polyline
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points="12,56 62,44 112,48 162,30 212,35 262,18 308,14"
                    />
                    <circle cx="162" cy="30" r="3.5" fill="var(--panel)" stroke="var(--accent)" strokeWidth="2" />
                    <circle cx="308" cy="14" r="3.5" fill="var(--panel)" stroke="var(--accent)" strokeWidth="2" />
                  </svg>
                </div>

                <div className="lp-preview-rows">
                  <div className="lp-preview-row">
                    <div>
                      <strong>/release</strong>
                      <span className="muted small">Chrome · Desktop · GitHub</span>
                    </div>
                    <span className="lp-preview-count">74 clicks</span>
                  </div>
                  <div className="lp-preview-row">
                    <div>
                      <strong>/resume</strong>
                      <span className="muted small">Safari · iOS · Direct</span>
                    </div>
                    <span className="lp-preview-count">54 clicks</span>
                  </div>
                </div>

                <p className="lp-preview-note">
                  <Eye size={14} strokeWidth={1.9} /> Honest preview only — your account begins at 0 links and counts only real visits.
                </p>
              </div>
            </motion.aside>
          </div>
        </section>

        <section id="problem" className="lp-section lp-section-alt">
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="lp-eyebrow">The problem</p>
              <h2>Shortening a link shouldn&apos;t trade away clarity or control</h2>
              <p className="muted">
                Sharing raw links breaks clean layouts, while bloated shorteners hide simple numbers behind busy interfaces.
              </p>
            </div>
            <div className="lp-problem-grid">
              {PROBLEM_ITEMS.map((item, idx) => (
                <article key={item.title} className="lp-problem-card">
                  <Badge variant="amber">0{idx + 1}</Badge>
                  <h3>{item.title}</h3>
                  <p className="muted">{item.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="lp-eyebrow">Features</p>
              <h2>Everything built in, nothing invented</h2>
              <p className="muted">
                Focused tools for creating, organizing, inspecting, and protecting your links across web and API workflows.
              </p>
            </div>
            <div className="lp-features-grid">
              {FEATURES.map(f => (
                <article key={f.title} className="card lp-feature-card">
                  <div className="lp-feature-head">
                    <f.icon size={18} strokeWidth={1.9} className="lp-feature-icon" aria-hidden="true" />
                    <h3>{f.title}</h3>
                  </div>
                  <p className="muted">{f.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="lp-section lp-section-alt">
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="lp-eyebrow">How it works</p>
              <h2>From long URL to live insights in three steps</h2>
            </div>
            <div className="lp-steps-grid">
              {STEPS.map(step => (
                <article key={step.num} className="card lp-step-card">
                  <span className="lp-step-num">{step.num}</span>
                  <h3>{step.title}</h3>
                  <p className="muted">{step.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="use-cases" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="lp-eyebrow">Use cases</p>
              <h2>Practical ways people use Shortly</h2>
            </div>
            <div className="lp-usecases-grid">
              {USE_CASES.map(uc => (
                <article key={uc.title} className="lp-usecase-card">
                  <Badge variant="amber">{uc.tag}</Badge>
                  <h3>{uc.title}</h3>
                  <p className="muted">{uc.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="lp-section lp-section-alt">
          <div className="lp-container lp-faq-wrap">
            <div className="lp-section-head">
              <p className="lp-eyebrow">FAQ</p>
              <h2>Common questions</h2>
              <p className="muted">Straight answers based on how Shortly works in code and production.</p>
            </div>
            <div className="lp-faq-list">
              {FAQS.map(item => (
                <details key={item.q} className="lp-faq-item">
                  <summary>
                    <span>{item.q}</span>
                    <ChevronDown size={18} strokeWidth={1.9} aria-hidden="true" />
                  </summary>
                  <p className="muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section">
          <div className="lp-container">
            <div className="lp-final-cta">
              <div>
                <h2>Ready to create your first short link?</h2>
                <p>Open a free account in seconds and start tracking real clicks with full control.</p>
              </div>
              <div className="lp-final-cta-btns">
                <Button variant="primary" onClick={() => openAuth('signup')}>
                  Get started <ArrowRight size={16} strokeWidth={2} />
                </Button>
                <Button variant="outline" className="lp-dark-btn" onClick={() => openAuth('login')}>
                  Log in
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-grid">
          <div className="lp-footer-brand">
            <Logo />
            <p className="muted small">
              Decoupled React &amp; Node.js URL shortener with honest click analytics and privacy controls.
            </p>
          </div>
          <div className="lp-footer-col">
            <strong>Product</strong>
            <a href="#problem">Problem</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#use-cases">Use cases</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="lp-footer-col">
            <strong>Account</strong>
            <button type="button" onClick={() => openAuth('login')}>Log in</button>
            <button type="button" onClick={() => openAuth('signup')}>Create account</button>
          </div>
          <div className="lp-footer-col">
            <strong>Project</strong>
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              <LuGithub size={15} style={{ marginRight: '6px' }} /> GitHub Repository
            </a>
            <span className="muted small">Made by Sujal Kathait</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export { LandingPage }
