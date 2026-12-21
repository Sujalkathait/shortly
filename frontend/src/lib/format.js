function safeCsvCell(value) {
  const str = String(value ?? '')
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  return `"${neutralized.replace(/"/g, '""')}"`
}

export function exportLinksCsv(links) {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const rows = [['Title', 'Short URL', 'Original URL', 'Clicks', 'Created', 'Label'],
    ...links.map(l => [l.title, l.shortUrl || `${origin}/${l.code}`, l.url, l.clicks, l.created, l.label])]
  const csv = rows.map(r => r.map(safeCsvCell).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = 'shortly-links.csv'; a.click(); URL.revokeObjectURL(a.href)
}
const fadeUp = { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 } }

export function timeAgo(iso) {
  if (!iso) return 'Just now'
  const then = new Date(iso.replace(' ', 'T') + (iso.includes('Z') ? '' : 'Z')).getTime()
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000))
  if (mins < 2) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? '1d ago' : `${days}d ago`
}
export const normalizeLink = l => ({
  ...l,
  created: l.created || timeAgo(l.createdAt),
  favicon: l.favicon || (l.title || '?')[0].toUpperCase(),
  color: l.color || '#94a3b8',
})
