import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Copy, Link2, MoreHorizontal, Plus, Search, Trash2, ExternalLink } from 'lucide-react'
import { api } from '../../services/api.js'

function ManageLinksPage({ links, setLinks, query, setQuery, copy, shortUrl, setToast, go }) {
  const [sort, setSort] = useState('newest')
  const [menuState, setMenuState] = useState(null) // { id, top, right }
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    if (!menuState) return
    const close = () => setMenuState(null)
    const onKey = e => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [menuState])

  const effectiveQ = query.trim().toLowerCase()
  const rows = useMemo(() => {
    const filtered = links.filter(l => [l.title, l.code, l.url, l.label].join(' ').toLowerCase().includes(effectiveQ))
    if (sort === 'clicks') return [...filtered].sort((a, b) => b.clicks - a.clicks)
    if (sort === 'title') return [...filtered].sort((a, b) => a.title.localeCompare(b.title))
    return filtered
  }, [links, effectiveQ, sort])

  const openMenu = (id, event) => {
    if (menuState?.id === id) {
      setMenuState(null)
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const menuHeight = 148
    const openUp = rect.bottom + menuHeight > window.innerHeight - 16
    setMenuState({
      id,
      top: openUp ? Math.max(12, rect.top - menuHeight) : rect.bottom + 6,
      right: Math.max(12, window.innerWidth - rect.right),
    })
  }

  const activeLink = menuState ? rows.find(l => l.id === menuState.id) : null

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
              {rows.map(l => (
                <tr key={l.id}>
                  <td data-label="Title">
                    <span className="title-cell"><span className="favicon" style={{ color: l.color }}>{l.favicon}</span>
                      <span><strong>{l.title}</strong>{l.label && l.label !== 'General' && <span className="label-chip">{l.label}</span>}
                      <small className="muted mono">{l.url}</small></span></span>
                  </td>
                  <td data-label="Short code"><button className="code mono" onClick={() => copy(shortUrl(l))} title="Copy short link">{l.code} <Copy size={12} /></button></td>
                  <td data-label="Clicks"><span className="clicks-pill">{l.clicks}</span></td>
                  <td data-label="Created" className="muted">{l.created}</td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Actions for ${l.title}`}
                      aria-haspopup="menu"
                      aria-expanded={menuState?.id === l.id}
                      onClick={e => openMenu(l.id, e)}
                    >
                      <MoreHorizontal size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeLink && menuState && (
        <>
          <button type="button" className="menu-scrim" aria-label="Close actions menu" onClick={() => setMenuState(null)} />
          <div
            className="menu menu-floating css-fade-in"
            role="menu"
            style={{ top: `${menuState.top}px`, right: `${menuState.right}px` }}
          >
            <button type="button" role="menuitem" onClick={() => { copy(shortUrl(activeLink)); setMenuState(null) }}>
              <Copy size={15} /> Copy link
            </button>
            <a role="menuitem" href={activeLink.url} target="_blank" rel="noreferrer" onClick={() => setMenuState(null)}>
              <ExternalLink size={15} /> Open original
            </a>
            <button
              type="button"
              role="menuitem"
              className="danger"
              disabled={busyId === activeLink.id}
              onClick={async () => {
                setBusyId(activeLink.id)
                try {
                  await api.deleteLink(activeLink.id)
                  setLinks(prev => prev.filter(x => x.id !== activeLink.id))
                  setToast(`${activeLink.title} link deleted`)
                } catch (err) {
                  setToast(err.message)
                } finally {
                  setBusyId(null)
                  setMenuState(null)
                }
              }}
            >
              <Trash2 size={15} /> {busyId === activeLink.id ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </>
      )}
    </section>
  )
}

export { ManageLinksPage }
