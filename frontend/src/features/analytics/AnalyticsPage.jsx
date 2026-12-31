import { useRef, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Clock3,
  Download,
  Globe,
  Link2,
  MonitorSmartphone,
  MousePointerClick,
  RefreshCw,
  Share2,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { TrendChart } from '../../components/TrendChart.jsx'
import { PageSkeleton } from '../../components/Loaders.jsx'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { RadioGroup } from '../../components/ui/Controls.jsx'
import { useAnalytics } from '../../hooks/useAnalytics.js'
import { useGsapDashboardMotion } from '../../lib/gsap.js'
import { exportLinksCsv, timeAgo } from '../../lib/format.js'

const RANGE_OPTIONS = [
  { value: '7D', label: '7D' },
  { value: '14D', label: '14D' },
  { value: '30D', label: '30D' },
]

function BreakdownCard({ title, icon: Icon, rows, empty }) {
  return (
    <section className="card">
      <div className="card-head"><h2>{Icon && <Icon size={17} strokeWidth={1.85} />} {title}</h2></div>
      {rows?.length ? (
        <ul className="top-list">
          {rows.slice(0, 5).map(r => (
            <li key={r.name}>
              <span className="top-name wide">{r.name}</span>
              <span className="bar-track"><span data-gsap="bar-x" className="bar" style={{ width: `${Math.max(r.percent, 3)}%` }} /></span>
              <strong>{r.clicks}</strong>
              <span className="muted pct">{r.percent}%</span>
            </li>
          ))}
        </ul>
      ) : <p className="muted small">{empty}</p>}
    </section>
  )
}

function AnalyticsPage({ defaultRange = '7D', links }) {
  const rootRef = useRef(null)
  const [range, setRange] = useState(defaultRange)
  const { data: a, error, loading, retry } = useAnalytics(range, links)
  const total = links.reduce((s, l) => s + l.clicks, 0)
  const days = parseInt(range)

  useGsapDashboardMotion(rootRef, [range, loading, a?.clicksInRange])

  if (loading) return <PageSkeleton />
  if (error || !a) {
    return (
      <section className="card page-loading">
        <h1>Analytics</h1>
        <p className="error" role="alert">Could not load analytics. {error}</p>
        <Button variant="ghost" onClick={retry}><RefreshCw size={15} strokeWidth={1.85} /> Try again</Button>
      </section>
    )
  }

  const topLinks = [...links].sort((x, y) => y.clicks - x.clicks).slice(0, 5)
  const most = topLinks[0]
  const growthUp = a.growthPercent >= 0
  const peakHour = a.hourly.reduce((m, h) => (h.clicks > m.clicks ? h : m), a.hourly[0])
  const hourLabel = h => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'AM' : 'PM'}`

  const kpis = [
    {
      icon: MousePointerClick,
      label: `Clicks · ${range}`,
      value: a.clicksInRange,
      sub: (
        <span className={growthUp ? 'growth up' : 'growth down'}>
          {growthUp ? <ArrowUpRight size={14} strokeWidth={2} /> : <ArrowDownRight size={14} strokeWidth={2} />}
          {Math.abs(a.growthPercent)}% vs previous {days} days
        </span>
      ),
    },
    { icon: TrendingUp, label: 'Avg clicks / day', value: a.avgPerDay, sub: `Best day: ${a.bestDay?.clicks || 0} clicks` },
    { icon: Link2, label: 'Total clicks', value: total, sub: `Across ${links.length} links` },
    {
      icon: Zap,
      label: 'Top link',
      value: most?.title || '—',
      sub: most ? `${most.clicks} clicks · ${total ? Math.round((most.clicks / total) * 100) : 0}% of all clicks` : 'No links yet',
    },
  ]

  return (
    <div ref={rootRef}>
      <div className="page-head">
        <div>
          <h1>Analytics</h1>
          <p className="muted">{total} total clicks across {links.length} links</p>
        </div>
        <div className="page-head-actions">
          <RadioGroup value={range} onChange={setRange} options={RANGE_OPTIONS} ariaLabel="Analytics range" />
          <Button variant="primary" disabled={!links.length} onClick={() => exportLinksCsv(links)}>
            <Download size={15} strokeWidth={1.85} /> Export CSV
          </Button>
        </div>
      </div>

      <div className="stats">
        {kpis.map(k => (
          <article key={k.label} data-gsap="card" className="card stat">
            <p className="stat-label"><k.icon size={14} strokeWidth={2} /> {k.label}</p>
            <p className="stat-value">{k.value}</p>
            <p className="delta">{k.sub}</p>
          </article>
        ))}
      </div>

      <div className="dash-grid analytics-main">
        <section className="card chart-card">
          <div className="card-head">
            <h2><TrendingUp size={17} strokeWidth={1.85} /> Click Trend</h2>
            <span className="muted small">{a.clicksInRange} clicks in {days} days</span>
          </div>
          <TrendChart range={range} data={a.trend.map(d => d.clicks)} dates={a.trend.map(d => d.date)} />
        </section>

        <section className="card">
          <div className="card-head">
            <h2><Clock3 size={17} strokeWidth={1.85} /> Activity by Hour</h2>
            <Badge variant="amber">Peak {hourLabel(peakHour.hour)}</Badge>
          </div>
          <div className="hour-bars" role="img" aria-label={`Clicks by hour, peak at ${hourLabel(peakHour.hour)}`}>
            {a.hourly.map(h => (
              <span key={h.hour} className="hour-col" title={`${hourLabel(h.hour)}: ${h.clicks} clicks`}>
                <span
                  data-gsap="bar-y"
                  className={`hour-bar ${h.hour === peakHour.hour && peakHour.clicks > 0 ? 'peak' : ''}`}
                  style={{ height: `${Math.max(6, (h.clicks / Math.max(peakHour.clicks, 1)) * 100)}%` }}
                />
              </span>
            ))}
          </div>
          <div className="hour-labels"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span></div>
          <div className="weekday-row">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => {
              const clicks = a.weekday.find(w => w.day === i)?.clicks || 0
              const max = Math.max(...a.weekday.map(w => w.clicks), 1)
              return (
                <div key={d} className="weekday" title={`${d}: ${clicks} clicks`}>
                  <span className="weekday-bar"><span data-gsap="bar-y" style={{ height: `${Math.max(8, (clicks / max) * 100)}%` }} /></span>
                  <small>{d}</small><strong>{clicks}</strong>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <div className="analytics-grid">
        <BreakdownCard title="Browsers" icon={Globe} rows={a.browserOnly} empty="No clicks in this period yet." />
        <BreakdownCard title="Devices / OS" icon={MonitorSmartphone} rows={a.operatingSystems} empty="No clicks in this period yet." />
        <BreakdownCard title="Traffic Sources" icon={Share2} rows={a.referrers} empty="No clicks in this period yet." />
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head"><h2><BarChart3 size={17} strokeWidth={1.85} /> Top Links</h2></div>
          {topLinks.length ? (
            <ul className="top-list">
              {topLinks.map(l => (
                <li key={l.id}>
                  <span className="top-name">{l.title}<small className="muted mono"> /{l.code}</small></span>
                  <span className="bar-track"><span data-gsap="bar-x" className="bar" style={{ width: `${total ? Math.max((l.clicks / total) * 100, 3) : 0}%` }} /></span>
                  <strong>{l.clicks}</strong>
                  <span className="muted pct">{total ? Math.round((l.clicks / total) * 100) : 0}%</span>
                </li>
              ))}
            </ul>
          ) : <p className="muted small">Create your first link to see rankings.</p>}
        </section>

        <section className="card">
          <div className="card-head"><h2><MousePointerClick size={17} strokeWidth={1.85} /> Recent Clicks</h2></div>
          {a.recentClicks.length ? (
            <ul className="recent rich">
              {a.recentClicks.slice(0, 6).map((c, i) => (
                <li key={`${c.code}-${c.created_at}-${i}`}>
                  <MousePointerClick size={15} strokeWidth={1.85} className="activity-icon" aria-hidden="true" />
                  <span className="recent-main">
                    <strong>{c.title}</strong>
                    <small className="muted">{c.browser} · {c.os} · {c.referrer || 'Direct'}</small>
                  </span>
                  <span className="muted small">{timeAgo(c.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="muted small">No clicks yet — share a link to start tracking.</p>}
        </section>
      </div>
    </div>
  )
}

export { AnalyticsPage }
