import { useRef, useState } from 'react'
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  ChevronDown,
  Copy,
  Link2,
  MousePointerClick,
  Plus,
  RefreshCw,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { TrendChart } from '../../components/TrendChart.jsx'
import { ChartSkeleton, DotsLoader } from '../../components/Loaders.jsx'
import { useAnalytics } from '../../hooks/useAnalytics.js'
import { useGsapDashboardMotion } from '../../lib/gsap.js'
import { timeAgo } from '../../lib/format.js'

function getGreeting(name) {
  const hour = new Date().getHours()
  const salutation = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const first = String(name || '').trim().split(/\s+/)[0]
  return first ? `${salutation}, ${first}` : salutation
}

function DashboardPage({ user, defaultRange = '7D', links, go, setSettingsSection, copy, shortUrl }) {
  const rootRef = useRef(null)
  const [range, setRange] = useState(defaultRange)
  const { data: analytics, error: analyticsError, loading, retry } = useAnalytics(range, links)
  const totalClicks = links.reduce((s, l) => s + l.clicks, 0)
  const sortedByClicks = [...links].sort((a, b) => b.clicks - a.clicks)
  const most = sortedByClicks[0]
  const rangeClicks = analytics ? analytics.trend.reduce((s, d) => s + d.clicks, 0) : 0
  const unclickedLinks = links.filter(l => l.clicks === 0)
  const trackingPaused = user?.preferences?.tracking === false

  const stats = [
    { icon: Link2, label: 'Total Links', value: links.length, sub: links.length ? 'Active short URLs' : 'None created yet' },
    { icon: MousePointerClick, label: 'Total Clicks', value: totalClicks, sub: 'All time' },
    { icon: Zap, label: `Clicks · ${range}`, value: !analytics ? '—' : rangeClicks, sub: `Last ${parseInt(range)} days` },
    { icon: TrendingUp, label: 'Top Link', value: most?.title || '—', sub: most ? `${most.clicks} clicks` : 'No links yet' },
  ]

  const recent = analytics?.recentClicks?.slice(0, 5) || []

  useGsapDashboardMotion(rootRef, [links.length, loading])

  const attentionItems = []
  if (trackingPaused) {
    attentionItems.push({
      id: 'tracking-off',
      badge: 'Paused',
      title: 'Click tracking is turned off',
      text: 'Redirects still work, but new clicks are not being logged.',
      actionLabel: 'Open settings',
      action: () => { setSettingsSection('preferences'); go('settings') },
    })
  }
  if (links.length === 0) {
    attentionItems.push({
      id: 'no-links',
      badge: 'Setup',
      title: 'Create your first short link',
      text: 'Paste any long URL to generate a clean short code or custom alias.',
      actionLabel: 'Create link',
      action: () => go('create'),
    })
  } else if (unclickedLinks.length > 0) {
    const sample = unclickedLinks[0]
    attentionItems.push({
      id: 'unclicked',
      badge: `${unclickedLinks.length} pending`,
      title: `“${sample.title}” has 0 clicks yet`,
      text: unclickedLinks.length > 1
        ? `${unclickedLinks.length} links haven't been opened yet. Copy and share one to start tracking.`
        : 'Your link is live. Copy and share it to verify redirects and analytics.',
      actionLabel: 'Copy link',
      action: () => copy(shortUrl(sample)),
    })
  }

  return (
    <div ref={rootRef}>
      <div className="page-head">
        <div>
          <h1>{getGreeting(user?.name)}</h1>
          <p className="muted">Track your links, real click activity, and items needing attention.</p>
        </div>
        <div className="page-head-actions">
          <label className="select-wrap">
            <CalendarDays size={16} strokeWidth={1.85} />
            <span className="sr-only">Date range</span>
            <select value={range} onChange={e => setRange(e.target.value)} aria-label="Date range">
              <option value="7D">Last 7 days</option>
              <option value="14D">Last 14 days</option>
              <option value="30D">Last 30 days</option>
            </select>
            <ChevronDown size={15} strokeWidth={1.85} />
          </label>
          <button type="button" className="btn-primary" onClick={() => go('create')}>
            <Plus size={16} strokeWidth={2} /> New link
          </button>
        </div>
      </div>

      <div className="stats">
        {stats.map(s => (
          <article key={s.label} data-gsap="card" className="card stat">
            <p className="stat-label"><s.icon size={14} strokeWidth={2} /> {s.label}</p>
            <p className="stat-value">{s.value}</p>
            <p className="delta">{s.sub}</p>
          </article>
        ))}
      </div>

      <div className="dash-grid">
        <section className="card chart-card">
          <div className="card-head">
            <h2><TrendingUp size={17} strokeWidth={1.85} /> Click Trend</h2>
            <div className="seg" role="group" aria-label="Chart range">
              {['7D', '14D', '30D'].map(r => (
                <button key={r} type="button" className={range === r ? 'active' : ''} aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>
              ))}
            </div>
          </div>
          {loading ? (
            <ChartSkeleton />
          ) : analyticsError ? (
            <div className="inline-error">
              <p className="error" role="alert">Could not load click trend. {analyticsError}</p>
              <button type="button" className="btn-ghost small-btn" onClick={retry}>
                <RefreshCw size={14} strokeWidth={1.85} /> Retry
              </button>
            </div>
          ) : (
            <TrendChart range={range} data={analytics?.trend.map(d => d.clicks)} dates={analytics?.trend.map(d => d.date)} />
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2><BarChart3 size={17} strokeWidth={1.85} /> Top Links</h2>
            <button type="button" className="link-btn" onClick={() => go('manage')}>View all →</button>
          </div>
          {links.length ? (
            <ul className="top-list">
              {sortedByClicks.slice(0, 5).map(l => (
                <li key={l.id}>
                  <span className="top-name">{l.title}</span>
                  <span className="bar-track">
                    <span data-gsap="bar-x" className="bar" style={{ width: `${most?.clicks ? (l.clicks / most.clicks) * 100 : 0}%` }} />
                  </span>
                  <strong>{l.clicks}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-inline">
              <p className="muted">No links yet. Create your first short URL to see top performers here.</p>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2><MousePointerClick size={17} strokeWidth={1.85} /> Recent Activity</h2>
            <button type="button" className="link-btn" onClick={() => go('analytics')}>Full analytics →</button>
          </div>
          {loading ? (
            <p className="muted" role="status">Loading <DotsLoader label="" /></p>
          ) : analyticsError ? (
            <button type="button" className="btn-ghost small-btn" onClick={retry}>
              <RefreshCw size={14} strokeWidth={1.85} /> Retry
            </button>
          ) : recent.length ? (
            <ul className="recent rich">
              {recent.map((c, idx) => (
                <li key={`${c.code || c.browser}-${c.created_at}-${idx}`}>
                  <span className="activity-dot" aria-hidden="true" />
                  <span className="recent-main">
                    <strong>{c.title || `/${c.code || ''}`}</strong>
                    <small className="muted">{c.browser} · {c.os} · {c.referrer || 'Direct'}</small>
                  </span>
                  <span className="muted small right">{timeAgo(c.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No clicks recorded yet. Share a short link to see live visits here.</p>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2><AlertCircle size={17} strokeWidth={1.85} /> Needs Attention</h2>
            {attentionItems.length > 0 && <span className="amber-badge">{attentionItems.length}</span>}
          </div>
          {attentionItems.length ? (
            <ul className="attention-list">
              {attentionItems.map(item => (
                <li key={item.id} className="attention-item">
                  <div className="attention-copy">
                    <div className="attention-title-row">
                      <strong>{item.title}</strong>
                      <span className="amber-badge">{item.badge}</span>
                    </div>
                    <p className="muted small">{item.text}</p>
                  </div>
                  <button type="button" className="btn-ghost small-btn" onClick={item.action}>
                    {item.id === 'unclicked' && <Copy size={14} strokeWidth={1.85} />}
                    {item.actionLabel}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Everything looks healthy. All links are active and recording real clicks.</p>
          )}
        </section>
      </div>
    </div>
  )
}

export { DashboardPage }
