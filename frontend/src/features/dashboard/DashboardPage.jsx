import { useState } from 'react'
import { motion } from 'motion/react'
import { BarChart3, CalendarDays, ChevronDown, Copy, Link2, Lock, MousePointerClick, Plus, TrendingUp, Zap } from 'lucide-react'
import { TrendChart } from '../../components/TrendChart.jsx'
import { useAnalytics } from '../../hooks/useAnalytics.js'
import { trendData } from '../../lib/demo-data.js'
import { timeAgo } from '../../lib/format.js'

function DashboardPage({ links, backend, go, copy, shortUrl }) {
  const [range, setRange] = useState('7D')
  const { data: analytics, error: analyticsError, loading } = useAnalytics(backend, range, links)
  const totalClicks = links.reduce((s, l) => s + l.clicks, 0)
  const most = [...links].sort((a, b) => b.clicks - a.clicks)[0]
  const rangeClicks = analytics ? analytics.trend.reduce((s, d) => s + d.clicks, 0)
    : backend ? 0 : trendData[range].reduce((a, b) => a + b, 0)
  const stats = [
    { icon: Link2, label: 'Total URLs', value: links.length, sub: links.length ? 'All time' : 'Create your first link', cls: '' },
    { icon: MousePointerClick, label: 'Total Clicks', value: totalClicks, sub: 'All time', cls: '' },
    { icon: TrendingUp, label: 'Most Clicked', value: most?.title || '—', sub: `${most?.clicks || 0} clicks`, cls: '' },
    { icon: Zap, label: `Clicks · ${range}`, value: backend && !analytics ? '—' : rangeClicks, sub: `Last ${parseInt(range)} days`, cls: '', spark: analytics?.trend.map(d => d.clicks) || (backend ? null : trendData[range]) },
  ]
  const recent = analytics?.recentClicks?.length
    ? analytics.recentClicks.slice(0, 3).map(c => [`${c.browser} · ${c.os}`, timeAgo(c.created_at), 'var(--accent)', '●'])
    : backend ? [] : [['Chrome · Windows', '2 min ago', 'var(--muted)', '●'], ['Safari · iOS', '5 min ago', 'var(--muted)', '◎'], ['Firefox · Windows', '8 min ago', 'var(--muted)', '◉']]
  return (
    <>
      <div className="page-head">
        <div><h1>Dashboard</h1><p className="muted">Track your links and performance</p></div>
        <label className="select-wrap"><CalendarDays size={16} /><span className="sr-only">Date range</span>
          <select value={range} onChange={e => setRange(e.target.value)} aria-label="Date range">
            <option value="7D">Last 7 Days</option><option value="14D">Last 14 Days</option><option value="30D">Last 30 Days</option>
          </select><ChevronDown size={15} />
        </label>
      </div>

      <div className="stats">
        {stats.map((s, i) => (
          <motion.article key={s.label} className="card stat" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .06 }}>
            <div className="stat-body">
              <p className="stat-label"><s.icon size={14} /> {s.label}</p>
              <p className="stat-value">{s.value}</p>
              {s.sub && <p className="delta">{s.sub}</p>}
              {s.spark && (
                <svg className="spark" viewBox="0 0 120 28" aria-hidden="true">
                  <polyline fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
                    points={s.spark.map((v, i) => `${(i * 120) / (s.spark.length - 1)},${26 - (v / Math.max(...s.spark, 1)) * 22}`).join(' ')} />
                </svg>
              )}
            </div>
          </motion.article>
        ))}
      </div>

      <div className="dash-grid">
        <section className="card chart-card">
          <div className="card-head">
            <h2><TrendingUp size={17} /> Click Trend</h2>
            <div className="seg" role="group" aria-label="Chart range">
              {['7D', '14D', '30D'].map(r => (
                <button key={r} className={range === r ? 'active' : ''} aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>
              ))}
            </div>
          </div>
          {loading ? <p className="page-loading" role="status">Loading click trend…</p>
            : analyticsError ? <p className="error" role="alert">Could not load click trend. {analyticsError}</p>
              : <TrendChart range={range} data={analytics?.trend.map(d => d.clicks)} dates={analytics?.trend.map(d => d.date)} />}
        </section>

        <section className="card">
          <div className="card-head"><h2><BarChart3 size={17} /> Top URLs</h2><button className="link-btn" onClick={() => go('manage')}>View All →</button></div>
          {links.length ? <ul className="top-list">
            {[...links].sort((a, b) => b.clicks - a.clicks).slice(0, 5).map(l => (
              <li key={l.id}><span className="top-name">{l.title}</span>
                <span className="bar-track"><motion.span className="bar" initial={{ width: 0 }} animate={{ width: `${(l.clicks / (most?.clicks || 1)) * 100}%` }} transition={{ duration: .7, ease: 'easeOut' }} /></span>
                <strong>{l.clicks}</strong></li>
            ))}
          </ul> : <p className="muted">Create a link to see its performance here.</p>}
        </section>

        <section className="card">
          <div className="card-head"><h2>Recent Clicks</h2><button className="link-btn" onClick={() => go('analytics')}>View All →</button></div>
          {loading ? <p className="muted" role="status">Loading recent clicks…</p>
            : analyticsError ? <p className="error" role="alert">Recent clicks could not be loaded.</p>
            : recent.length ? <ul className="recent">
            {recent.map(([where, when, color, glyph], idx) => (
              <li key={`${where}-${when}-${idx}`}><span className="browser-dot" style={{ color }}>{glyph}</span><span>{where}</span><span className="muted small right">{when}</span></li>
            ))}
          </ul> : <p className="muted">No clicks yet. Share a link to get started.</p>}
        </section>

        <section className="card">
          <div className="card-head"><h2>Quick Actions</h2></div>
          <div className="quick">
            <button className="btn-primary" disabled={!most} onClick={() => most && copy(shortUrl(most))}><Copy size={16} /> Copy Link</button>
            <button className="btn-ghost" onClick={() => go('manage')}><Link2 size={16} /> Manage Links</button>
            <button className="btn-ghost" onClick={() => go('create')}><Plus size={16} /> Create New Link</button>
          </div>
        </section>

        <section className="card">
          <div className="card-head"><h2>Link Preview</h2>{most && <button className="link-btn" onClick={() => copy(shortUrl(most))}>Copy link</button>}</div>
          {most ? <LinkPreview link={most} /> : <p className="muted">Your first link will appear here.</p>}
        </section>
      </div>
    </>
  )
}

function LinkPreview({ link }) {
  return (
    <div className="preview">
      <div className="preview-thumb">
        <span className="preview-initial">{(link.title || '?')[0].toUpperCase()}</span>
        <span className="preview-domain mono">{(() => { try { return new URL(link.url).hostname.replace(/^www\./, '') } catch { return link.url } })()}</span>
      </div>
      <div>
        <p className="preview-title">{link.title}</p>
        <p className="muted small mono">{link.url}</p>
        <p className="secure"><Lock size={12} /> Secure · HTTPS</p>
      </div>
    </div>
  )
}

export { DashboardPage }
