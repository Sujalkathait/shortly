import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Copy, Link2, MoreHorizontal, Plus, Search, Trash2, ExternalLink } from 'lucide-react'
import { api } from '../../services/api.js'

function ManageLinksPage({ links, setLinks, query, setQuery, copy, shortUrl, setToast, go }) {
  const [sort, setSort] = useState('newest')
  const [menuId, setMenuId] = useState(null)
  useEffect(() => {
    if (!menuId) return
    const onKey = e => { if (e.key === 'Escape') setMenuId(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuId])
  const effectiveQ = query.trim().toLowerCase()
  const rows = useMemo(() => {
    const filtered = links.filter(l => [l.title, l.code, l.url, l.label].join(' ').toLowerCase().includes(effectiveQ))
    if (sort === 'clicks') return [...filtered].sort((a, b) => b.clicks - a.clicks)
    if (sort === 'title') return [...filtered].sort((a, b) => a.title.localeCompare(b.title))
    return filtered
  }, [links, effectiveQ, sort])

  return (
    <section className="card">
      <div className="card-head wrap">
        <h1 className="page-title">Manage Links</h1>
        <button className="btn-primary" onClick={() => go('create')}><Plus size={16} /> New Link</button>
      </div>
      <div className="manage-tools">
        <label className="search grow"><Search size={16} /><span className="sr-only">Search by title, code or URL</span>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by title, code or URL..." /></label>
        <label className="select-wrap"><span className="muted small">Sort:</span>
          <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort links">
            <option value="newest">Newest</option><option value="clicks">Most Clicks</option><option value="title">Title A–Z</option>
          </select><ChevronDown size={15} /></label>
      </div>

      {rows.length === 0 ? (
        <div className="empty">
          <Link2 size={34} />
          <p><strong>No links found</strong></p>
          <p className="muted small">{links.length ? 'Try a different search.' : 'Create your first short link.'}</p>
          <button className="btn-primary" onClick={() => go('create')}><Plus size={16} /> Create Short URL</button>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Title</th><th>Short Code</th><th>Clicks</th><th>Created</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              <AnimatePresence initial={false}>
                {rows.map(l => (
                  <motion.tr key={l.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <td data-label="Title">
                      <span className="title-cell"><span className="favicon" style={{ color: l.color }}>{l.favicon}</span>
                        <span><strong>{l.title}</strong>{l.label && l.label !== 'General' && <span className="label-chip">{l.label}</span>}
                        <small className="muted mono">{l.url}</small></span></span>
                    </td>
                    <td data-label="Short code"><button className="code mono" onClick={() => copy(shortUrl(l))} title="Copy short link">{l.code} <Copy size={12} /></button></td>
                    <td data-label="Clicks"><span className="clicks-pill">{l.clicks}</span></td>
                    <td data-label="Created" className="muted">{l.created}</td>
                    <td className="actions-cell">
                      <button className="icon-btn" aria-label={`Actions for ${l.title}`} aria-expanded={menuId === l.id} onClick={() => setMenuId(menuId === l.id ? null : l.id)}>
                        <MoreHorizontal size={18} />
                      </button>
                      {menuId === l.id && (
                        <>
                          <button className="menu-scrim" aria-label="Close menu" onClick={() => setMenuId(null)} />
                          <motion.div className="menu" role="menu" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
                            <button role="menuitem" onClick={() => { copy(shortUrl(l)); setMenuId(null) }}><Copy size={15} /> Copy link</button>
                            <a role="menuitem" href={l.url} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Open original</a>
                            <button role="menuitem" className="danger" onClick={async () => {
                              try { await api.deleteLink(l.id); setLinks(links.filter(x => x.id !== l.id)); setToast(`${l.title} link deleted`) }
                              catch (err) { setToast(err.message) }
                              setMenuId(null)
                            }}>
                              <Trash2 size={15} /> Delete
                            </button>
                          </motion.div>
                        </>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export { ManageLinksPage }
