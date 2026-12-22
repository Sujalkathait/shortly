import { useRef } from 'react'
import { useGsapScope } from '../lib/gsap.js'

function TrendChart({ range, data: realData, dates }) {
  const svgRef = useRef(null)
  const count = parseInt(range) || 7
  const data = realData && realData.length ? realData : Array.from({ length: count }, () => 0)
  const max = Math.max(3, ...data) * 1.15
  const W = 560, H = 190, pad = 26
  const denom = Math.max(1, data.length - 1)
  const pts = data.map((v, i) => [pad + (i * (W - pad * 2)) / denom, H - 22 - (v / max) * (H - 48)])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  const area = `${line} L${pts[pts.length - 1][0]},${H - 22} L${pts[0][0]},${H - 22} Z`
  const labels = dates?.length
    ? dates.map((d, i) => range === '7D' || i % Math.ceil(dates.length / 7) === 0
        ? new Date(d + 'T00:00:00Z').toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }) : '')
    : data.map((_, i) => (i % Math.ceil(data.length / 7) === 0 ? `${i + 1}` : ''))

  useGsapScope(svgRef, gsap => {
    const lineEl = svgRef.current.querySelector('[data-gsap="line"]')
    const areaEl = svgRef.current.querySelector('[data-gsap="area"]')
    if (lineEl) {
      const len = lineEl.getTotalLength?.() || 0
      if (len > 0) {
        gsap.fromTo(lineEl, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.out', clearProps: 'strokeDasharray,strokeDashoffset' })
      }
    }
    if (areaEl) {
      gsap.fromTo(areaEl, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: 'power2.out' })
    }
  }, [range, line])

  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`Click trend, last ${range}, peaking at ${Math.max(...data)} clicks`}>
      <defs>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity=".18" /><stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3].map(i => {
        const v = Math.round((max / 1.15) * i / 3)
        const y = H - 22 - (v / max) * (H - 48)
        return <g key={i}><line x1={pad} x2={W - pad} y1={y} y2={y} className="grid-line" /><text x={4} y={y + 4} className="axis">{v}</text></g>
      })}
      <path data-gsap="area" d={area} fill="url(#areaFill)" />
      <path data-gsap="line" d={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r={range === '7D' ? 4 : 2.6} fill="var(--panel)" stroke="var(--accent)" strokeWidth="2">
          <title>{`${labels[i] || `Day ${i + 1}`}: ${data[i]} clicks`}</title>
        </circle>
      ))}
      {labels.map((l, i) => l && <text key={i} x={pts[i][0]} y={H - 4} textAnchor="middle" className="axis">{l}</text>)}
    </svg>
  )
}

export { TrendChart }
