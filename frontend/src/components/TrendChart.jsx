import { motion } from 'motion/react'
import { Sun } from 'lucide-react'
import { trendData } from '../lib/demo-data.js'

function TrendChart({ range, data: realData, dates }) {
  const data = realData && realData.length ? realData : trendData[range]
  const max = Math.max(3, ...data) * 1.15
  const W = 560, H = 190, pad = 26
  const pts = data.map((v, i) => [pad + (i * (W - pad * 2)) / (data.length - 1), H - 22 - (v / max) * (H - 48)])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  const area = `${line} L${pts[pts.length - 1][0]},${H - 22} L${pts[0][0]},${H - 22} Z`
  const labels = dates?.length
    ? dates.map((d, i) => range === '7D' || i % Math.ceil(dates.length / 7) === 0
        ? new Date(d + 'T00:00:00Z').toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }) : '')
    : range === '7D' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : data.map((_, i) => (i % Math.ceil(data.length / 7) === 0 ? `${i + 1}` : ''))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`Click trend, last ${range}, peaking at ${Math.max(...data)} clicks`}>
      <defs>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--blue)" stopOpacity=".18" /><stop offset="100%" stopColor="var(--blue)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3].map(i => {
        const v = Math.round((max / 1.15) * i / 3)
        const y = H - 22 - (v / max) * (H - 48)
        return <g key={i}><line x1={pad} x2={W - pad} y1={y} y2={y} className="grid-line" /><text x={4} y={y + 4} className="axis">{v}</text></g>
      })}
      <motion.path key={range + 'a'} d={area} fill="url(#areaFill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .7 }} />
      <motion.path key={range} d={line} fill="none" stroke="var(--blue)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: .9, ease: 'easeOut' }} />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r={range === '7D' ? 4 : 2.6} fill="var(--panel)" stroke="var(--blue)" strokeWidth="2">
          <title>{`${labels[i] || `Day ${i + 1}`}: ${data[i]} clicks`}</title>
        </circle>
      ))}
      {labels.map((l, i) => l && <text key={i} x={pts[i][0]} y={H - 4} textAnchor="middle" className="axis">{l}</text>)}
    </svg>
  )
}

export { TrendChart }
