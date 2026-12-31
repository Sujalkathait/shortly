import { useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Link2,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import { Spinner } from '../../components/Loaders.jsx'
import { api } from '../../services/api.js'

const PAGE_SIZE = 10

function ManageLinksPage({ user, links, setLinks, query, setQuery, copy, shortUrl, setToast, go }) {
  const [sort, setSort] = useState('newest')
  const [labelFilter, setLabelFilter] = useState('all')
  const [pageIndex, setPageIndex] = useState(1)
  const [menuState, setMenuState] = useState(null) // { id, top, right }
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  const trackingPaused = user?.preferences?.tracking === false

  const labels = useMemo(() => {
    const set = new Set(links.map(l => l.label).filter(Boolean))
    return [...set].sort((a, b) => a.localeCompare(b))
  }, [links])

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
    const filtered = links.filter(l => {
      if (labelFilter !== 'all' && l.label !== labelFilter) return false
      if (!effectiveQ) return true
      return [l.title, l.code, l.url, l.label].join(' ').toLowerCase().includes(effectiveQ)
    })
    if (sort === 'clicks') return [...filtered].sort((a, b) => b.clicks - a.clicks)
    if (sort === 'fewest') return [...filtered].sort((a, b) => a.clicks - b.clicks)
    if (sort === 'title') return [...filtered].sort((a, b) => a.title.localeCompare(b.title))
    return filtered
  }, [links, effectiveQ, labelFilter, sort])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(pageIndex, totalPages)
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return rows.slice(start, start + PAGE_SIZE)
  }, [rows, safePage])

  useEffect(() => {
    setPageIndex(1)
  }, [effectiveQ, labelFilter, sort])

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

  const activeLink = menuState ? pagedRows.find(l => l.id === menuState.id) : null

  const getStatusBadge = link => {
    if (trackingPaused) return { cls: 'amber-badge', text: 'Tracking off' }
    if (link.clicks > 0) return { cls: 'success-badge', text: 'Active' }
    return { cls: 'amber-badge', text: 'No clicks' }
  }

  const performDelete = async () => {
    if (!confirmDelete) return
    setBusyId(confirmDelete.id)
    setDeleteError('')
    try {
      await api.deleteLink(confirmDelete.id)
      setLinks(prev => prev.filter(x => x.id !== confirmDelete.id))
      setToast(`${confirmDelete.title} link deleted`)
      setConfirmDelete(null)
    } catch (err) {
      setDeleteError(err.message || 'Could not delete link.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="card">
      <div className="card-head wrap">
        <div>
          <h1 className="page-title">Manage Links</h1>
          <p className="muted small" style={{ marginTop: '4px' }}>{links.length} total links</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => go('create')}>
          <Plus size={16} strokeWidth={2} /> New link
        </button>
      </div>

      <div className="manage-tools">
        <label className="search grow">
          <Search size={16} strokeWidth={1.85} />
          <span className="sr-only">Search by title, code, or URL</span>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by title, code, or URL..." />
          {query && (
            <button type="button" className="search-clear" aria-label="Clear filter" onClick={() => setQuery('')}>
              <X size={14} strokeWidth={2} />
            </button>
          )}
        </label>

        {labels.length > 1 && (
          <label className="select-wrap">
            <span className="muted small">Label:</span>
            <select value={labelFilter} onChange={e => setLabelFilter(e.target.value)} aria-label="Filter by label">
              <option value="all">All labels</option>
              {labels.map(lbl => <option key={lbl} value={lbl}>{lbl}</option>)}
            </select>
            <ChevronDown size={15} strokeWidth={1.85} />
          </label>
        )}

        <label className="select-wrap">
          <span className="muted small">Sort:</span>
          <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort links">
            <option value="newest">Newest</option>
            <option value="clicks">Most clicks</option>
            <option value="fewest">Fewest clicks</option>
            <option value="title">Title A–Z</option>
          </select>
          <ChevronDown size={15} strokeWidth={1.85} />
        </label>
      </div>

      {rows.length === 0 ? (
        <div className="empty">
          <Link2 size={32} strokeWidth={1.85} />
          <p><strong>No links found</strong></p>
          <p className="muted small">
            {links.length ? 'No links match your search or label filter.' : 'Create your first short link to start sharing.'}
          </p>
          {links.length ? (
            <button type="button" className="btn-ghost" onClick={() => { setQuery(''); setLabelFilter('all') }}>
              Reset filters
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => go('create')}>
              <Plus size={16} strokeWidth={2} /> Create Short URL
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Short Code</th>
                  <th>Status</th>
                  <th>Clicks</th>
                  <th>Created</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {pagedRows.map(l => {
                  const status = getStatusBadge(l)
                  return (
                    <tr key={l.id}>
                      <td data-label="Title">
                        <span className="title-cell">
                          <span className="favicon">{l.favicon}</span>
                          <span>
                            <strong>{l.title}</strong>
                            {l.label && l.label !== 'General' && <span className="label-chip">{l.label}</span>}
                            <small className="muted mono">{l.url}</small>
                          </span>
                        </span>
                      </td>
                      <td data-label="Short code">
                        <button type="button" className="code mono" onClick={() => copy(shortUrl(l))} title="Copy short link">
                          /{l.code} <Copy size={12} strokeWidth={1.9} />
                        </button>
                      </td>
                      <td data-label="Status">
                        <span className={status.cls}>{status.text}</span>
                      </td>
                      <td data-label="Clicks">
                        <span className="clicks-pill">{l.clicks}</span>
                      </td>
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
                          <MoreHorizontal size={18} strokeWidth={1.85} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination-bar">
              <span className="muted small">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, rows.length)} of {rows.length} links
              </span>
              <div className="pagination-btns">
                <button type="button" className="btn-ghost small-btn" disabled={safePage <= 1} onClick={() => setPageIndex(p => Math.max(1, p - 1))}>
                  <ChevronLeft size={15} strokeWidth={1.85} /> Previous
                </button>
                <span className="small muted">Page {safePage} of {totalPages}</span>
                <button type="button" className="btn-ghost small-btn" disabled={safePage >= totalPages} onClick={() => setPageIndex(p => Math.min(totalPages, p + 1))}>
                  Next <ChevronRight size={15} strokeWidth={1.85} />
                </button>
              </div>
            </div>
          )}
        </>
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
              <Copy size={15} strokeWidth={1.85} /> Copy link
            </button>
            <a role="menuitem" href={activeLink.url} target="_blank" rel="noreferrer" onClick={() => setMenuState(null)}>
              <ExternalLink size={15} strokeWidth={1.85} /> Open original
            </a>
            <button
              type="button"
              role="menuitem"
              className="danger"
              onClick={() => {
                setDeleteError('')
                setConfirmDelete(activeLink)
                setMenuState(null)
              }}
            >
              <Trash2 size={15} strokeWidth={1.85} /> Delete
            </button>
          </div>
        </>
      )}

      {confirmDelete && (
        <div className="overlay css-fade-in" onClick={() => !busyId && setConfirmDelete(null)}>
          <div className="share-modal delete-modal css-fade-up" role="alertdialog" aria-modal="true" aria-labelledby="delete-link-title"
            onClick={e => e.stopPropagation()}>
            <div className="card-head">
              <h2 id="delete-link-title">
                <TriangleAlert size={18} strokeWidth={1.9} className="danger-icon" /> Delete short link?
              </h2>
              <button type="button" className="icon-btn" aria-label="Cancel" disabled={Boolean(busyId)} onClick={() => setConfirmDelete(null)} autoFocus>
                <X size={17} strokeWidth={1.85} />
              </button>
            </div>
            <p className="muted small">
              <strong>{confirmDelete.title}</strong> (<span className="mono">/{confirmDelete.code}</span>) and its{' '}
              {confirmDelete.clicks} recorded clicks will be deleted permanently. The short URL will stop redirecting immediately.
            </p>
            {deleteError && <p className="error" role="alert">{deleteError}</p>}
            <div className="delete-actions">
              <button type="button" className="btn-ghost" disabled={Boolean(busyId)} onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button type="button" className="btn-danger" disabled={Boolean(busyId)} onClick={performDelete}>
                {busyId ? <Spinner size={15} label="Deleting link" /> : <Trash2 size={15} strokeWidth={1.85} />}
                {busyId ? 'Deleting…' : 'Delete link'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export { ManageLinksPage }
