import { useState } from 'react'
import { motion } from 'motion/react'
import { BarChart3, Link2, MousePointerClick, RefreshCw, Share2, TrendingUp, Zap, MonitorSmartphone, Globe, Clock3, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { TrendChart } from '../../components/TrendChart.jsx'
import { PageSkeleton } from '../../components/Loaders.jsx'
import { useAnalytics } from '../../hooks/useAnalytics.js'
import { timeAgo } from '../../lib/format.js'

function BreakdownCard({ title, icon: Icon, rows, empty }) {
  return (
    <section className="card">
      <div className="card-head"><h2>{Icon && <Icon size={17} />} {title}</h2></div>
      {rows?.length ? (
        <ul className="top-list">
          {rows.slice(0, 5).map(r => (
            <li key={r.name}><span className="top-name wide">{r.name}</span>
              <span className="bar-track"><motion.span className="bar" initial={{ width: 0 }} animate={{ width: `${Math.max(r.percent, 3)}%` }} transition={{ duration: .7 }} /></span>
              <strong>{r.clicks}</strong><span className="muted pct">{r.percent}%</span></li>
          ))}
        </ul>
      ) : <p className="muted small">{empty}</p>}
    </section>
  )
}

function AnalyticsPage({ defaultRange = '7D', links }) {
  const [range, setRange] = useState(defaultRange)
  const { data: a, error, loading, retry } = useAnalytics(range, links)
  const total = links.reduce((s, l) => s + l.clicks, 0)
  const days = parseInt(range)

  if (loading) return <PageSkeleton />
  if (error || !a) return (
    <section className="card page-loading">
      <h1>Analytics</h1>
      <p className="error" role="alert">Could not load analytics. {error}</p>
      <button className="btn-ghost" onClick={retry}><RefreshCw size={15} /> Try again</button>
    </section>
  )

  const topLinks = [...links].sort((x, y) => y.clicks - x.clicks).slice(0, 5)
  const most = topLinks[0]
  const growthUp = a.growthPercent >= 0
  const peakHour = a.hourly.reduce((m, h) => (h.clicks > m.clicks ? h : m), a.hourly[0])
  const hourLabel = h => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'AM' : 'PM'}`
  const kpis = [
    { icon: MousePointerClick, label: `Clicks · ${range}`, value: a.clicksInRange,
      sub: <span className={growthUp ? 'growth up' : 'growth down'}>{growthUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(a.growthPercent)}% vs previous {days} days</span> },
    { icon: TrendingUp, label: 'Avg clicks / day', value: a.avgPerDay, sub: `Best day: ${a.bestDay?.clicks || 0} clicks` },
    { icon: Link2, label: 'Total clicks', value: total, sub: `Across ${links.length} links` },
    { icon: Zap, label: 'Top link', value: most?.title || '—', sub: most ? `${most.clicks} clicks · ${total ? Math.round((most.clicks / total) * 100) : 0}% of all clicks` : 'No links yet' },
  ]
  return (
    <>
      <div className="page-head">
        <div><h1>Analytics</h1><p className="muted">{total} total clicks across {links.length} links</p></div>
        <div className="seg" role="group" aria-label="Analytics range">
          {['7D', '14D', '30D'].map(r => <button key={r} className={range === r ? 'active' : ''} aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>)}
        </div>
      </div>

      <div className="stats">
        {kpis.map((k, i) => (
          <motion.article key={k.label} className="card stat" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .06 }}>
            <div className="stat-body">
              <p className="stat-label"><k.icon size={14} /> {k.label}</p>
              <p className="stat-value">{k.value}</p>
              <p className="delta">{k.sub}</p>
            </div>
          </motion.article>
        ))}
      </div>

      <div className="dash-grid analytics-main">
        <section className="card chart-card">
          <div className="card-head"><h2><TrendingUp size={17} /> Click Trend</h2>
            <span className="muted small">{a.clicksInRange} clicks in {days} days</span></div>
          <TrendChart range={range} data={a.trend.map(d => d.clicks)} dates={a.trend.map(d => d.date)} />
        </section>
        <section className="card">
          <div className="card-head"><h2><Clock3 size={17} /> Activity by Hour</h2>
            <span className="muted small">Peak {hourLabel(peakHour.hour)}</span></div>
          <div className="hour-bars" role="img" aria-label={`Clicks by hour, peak at ${hourLabel(peakHour.hour)}`}>
            {a.hourly.map(h => (
              <span key={h.hour} className="hour-col" title={`${hourLabel(h.hour)}: ${h.clicks} clicks`}>
                <motion.span className={`hour-bar ${h.hour === peakHour.hour && peakHour.clicks > 0 ? 'peak' : ''}`}
                  initial={{ height: 2 }} animate={{ height: `${Math.max(6, (h.clicks / Math.max(peakHour.clicks, 1)) * 100)}%` }}
                  transition={{ duration: .6, delay: h.hour * .015 }} />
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
                  <span className="weekday-bar"><motion.span initial={{ height: 2 }} animate={{ height: `${Math.max(8, (clicks / max) * 100)}%` }} transition={{ duration: .6 }} /></span>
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
          <div className="card-head"><h2><BarChart3 size={17} /> Top Links</h2></div>
          {topLinks.length ? (
            <ul className="top-list">
              {topLinks.map(l => (
                <li key={l.id}><span className="top-name">{l.title}<small className="muted mono"> /{l.code}</small></span>
                  <span className="bar-track"><motion.span className="bar" initial={{ width: 0 }} animate={{ width: `${total ? Math.max((l.clicks / total) * 100, 3) : 0}%` }} transition={{ duration: .7 }} /></span>
                  <strong>{l.clicks}</strong><span className="muted pct">{total ? Math.round((l.clicks / total) * 100) : 0}%</span></li>
              ))}
            </ul>
          ) : <p className="muted small">Create your first link to see rankings.</p>}
        </section>
        <section className="card">
          <div className="card-head"><h2><MousePointerClick size={17} /> Recent Clicks</h2></div>
          {a.recentClicks.length ? (
            <ul className="recent rich">
              {a.recentClicks.slice(0, 6).map((c, i) => (
                <li key={`${c.code}-${c.created_at}-${i}`}>
                  <span className="browser-dot">●</span>
                  <span className="recent-main"><strong>{c.title}</strong>
                    <small className="muted">{c.browser} · {c.os} · {c.referrer || 'Direct'}</small></span>
                  <span className="muted small">{timeAgo(c.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="muted small">No clicks yet — share a link to start tracking.</p>}
        </section>
      </div>
    </>
  )
}

export { AnalyticsPage }
