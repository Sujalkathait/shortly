import { useEffect, useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Link2,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Checkbox, DateInput, SearchableSelect, Select } from '../../components/ui/Controls.jsx'
import { ConfirmDialog } from '../../components/ui/Dialog.jsx'
import { exportLinksCsv } from '../../lib/format.js'
import { api } from '../../services/api.js'

const PAGE_SIZE = 10

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'clicks', label: 'Most clicks' },
  { value: 'fewest', label: 'Fewest clicks' },
  { value: 'title', label: 'Title A–Z' },
]

function parseLinkDate(iso) {
  if (!iso) return ''
  const parsed = new Date(String(iso).replace(' ', 'T') + (String(iso).includes('Z') ? '' : 'Z'))
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toISOString().slice(0, 10)
}

function ManageLinksPage({ user, links, setLinks, query, setQuery, copy, shortUrl, setToast, go }) {
  const [sort, setSort] = useState('newest')
  const [labelFilter, setLabelFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [pageIndex, setPageIndex] = useState(1)
  const [selectedIds, setSelectedIds] = useState([])
  const [menuState, setMenuState] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null) // single link or { bulk: [...] }
  const [busyDelete, setBusyDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const trackingPaused = user?.preferences?.tracking === false

  const labelOptions = useMemo(() => {
    const set = new Set(links.map(l => l.label).filter(Boolean))
    return [{ value: 'all', label: 'All labels' }, ...[...set].sort((a, b) => a.localeCompare(b)).map(l => ({ value: l, label: l }))]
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
      if (fromDate) {
        const day = parseLinkDate(l.createdAt)
        if (!day || day < fromDate) return false
      }
      if (!effectiveQ) return true
      return [l.title, l.code, l.url, l.label].join(' ').toLowerCase().includes(effectiveQ)
    })
    if (sort === 'clicks') return [...filtered].sort((a, b) => b.clicks - a.clicks)
    if (sort === 'fewest') return [...filtered].sort((a, b) => a.clicks - b.clicks)
    if (sort === 'title') return [...filtered].sort((a, b) => a.title.localeCompare(b.title))
    return filtered
  }, [links, effectiveQ, labelFilter, fromDate, sort])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(pageIndex, totalPages)
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return rows.slice(start, start + PAGE_SIZE)
  }, [rows, safePage])

  useEffect(() => {
    setPageIndex(1)
  }, [effectiveQ, labelFilter, fromDate, sort])

  const allOnPageSelected = pagedRows.length > 0 && pagedRows.every(l => selectedIds.includes(l.id))
  const toggleAllOnPage = checked => {
    if (checked) {
      setSelectedIds(prev => [...new Set([...prev, ...pagedRows.map(l => l.id)])])
    } else {
      const pageIds = new Set(pagedRows.map(l => l.id))
      setSelectedIds(prev => prev.filter(id => !pageIds.has(id)))
    }
  }
  const toggleRow = (id, checked) => {
    setSelectedIds(prev => (checked ? [...new Set([...prev, id])] : prev.filter(x => x !== id)))
  }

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
    if (trackingPaused) return { variant: 'amber', text: 'Tracking off' }
    if (link.clicks > 0) return { variant: 'success', text: 'Active' }
    return { variant: 'amber', text: 'No clicks' }
  }

  const performDelete = async () => {
    if (!confirmDelete) return
    setBusyDelete(true)
    setDeleteError('')
    try {
      if (confirmDelete.bulk) {
        const ids = confirmDelete.bulk
        for (const id of ids) {
          await api.deleteLink(id)
        }
        const removedSet = new Set(ids)
        setLinks(prev => prev.filter(x => !removedSet.has(x.id)))
        setSelectedIds([])
        setToast(`${ids.length} links deleted`)
      } else {
        await api.deleteLink(confirmDelete.id)
        setLinks(prev => prev.filter(x => x.id !== confirmDelete.id))
        setSelectedIds(prev => prev.filter(id => id !== confirmDelete.id))
        setToast(`${confirmDelete.title} link deleted`)
      }
      setConfirmDelete(null)
    } catch (err) {
      setDeleteError(err.message || 'Could not delete link.')
    } finally {
      setBusyDelete(false)
    }
  }

  return (
    <section className="card">
      <div className="card-head wrap">
        <div>
          <h1 className="page-title">Manage Links</h1>
          <p className="muted small" style={{ marginTop: '4px' }}>{links.length} total links</p>
        </div>
        <Button variant="primary" onClick={() => go('create')}>
          <Plus size={16} strokeWidth={2} /> New link
        </Button>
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

        {labelOptions.length > 2 && (
          <SearchableSelect
            label="Label:"
            value={labelFilter}
            onChange={setLabelFilter}
            options={labelOptions}
            placeholder="Find label…"
            ariaLabel="Filter by label"
          />
        )}

        <DateInput
          label="From:"
          value={fromDate}
          max={new Date().toISOString().slice(0, 10)}
          onChange={setFromDate}
          ariaLabel="Filter created from date"
        />

        <Select label="Sort:" value={sort} onChange={setSort} options={SORT_OPTIONS} ariaLabel="Sort links" />
      </div>

      {selectedIds.length > 0 && (
        <div className="bulk-bar" role="region" aria-label="Selected links actions">
          <span className="small"><strong>{selectedIds.length}</strong> selected</span>
          <div className="bulk-bar-actions">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                exportLinksCsv(links.filter(l => selectedIds.includes(l.id)))
                setToast('Exported selected links')
              }}
            >
              <Download size={14} strokeWidth={1.85} /> Export selected
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                setDeleteError('')
                setConfirmDelete({ bulk: selectedIds })
              }}
            >
              <Trash2 size={14} strokeWidth={1.85} /> Delete selected
            </Button>
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="empty">
          <Link2 size={32} strokeWidth={1.85} />
          <p><strong>No links found</strong></p>
          <p className="muted small">
            {links.length ? 'No links match your search or date filter.' : 'Create your first short link to start sharing.'}
          </p>
          {links.length ? (
            <Button variant="ghost" onClick={() => { setQuery(''); setLabelFilter('all'); setFromDate('') }}>
              Reset filters
            </Button>
          ) : (
            <Button variant="primary" onClick={() => go('create')}>
              <Plus size={16} strokeWidth={2} /> Create Short URL
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>
                    <Checkbox checked={allOnPageSelected} onChange={toggleAllOnPage} aria-label="Select all links on this page" />
                  </th>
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
                      <td className="check-cell">
                        <Checkbox
                          checked={selectedIds.includes(l.id)}
                          onChange={c => toggleRow(l.id, c)}
                          aria-label={`Select ${l.title}`}
                        />
                      </td>
                      <td data-label="Title">
                        <span className="title-cell">
                          <span className="favicon">{l.favicon}</span>
                          <span>
                            <strong>{l.title}</strong>
                            {l.label && l.label !== 'General' && <Badge variant="amber" className="label-chip-inline">{l.label}</Badge>}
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
                        <Badge variant={status.variant}>{status.text}</Badge>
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
                <Button variant="ghost" size="sm" disabled={safePage <= 1} onClick={() => setPageIndex(p => Math.max(1, p - 1))}>
                  <ChevronLeft size={15} strokeWidth={1.85} /> Previous
                </Button>
                <span className="small muted">Page {safePage} of {totalPages}</span>
                <Button variant="ghost" size="sm" disabled={safePage >= totalPages} onClick={() => setPageIndex(p => Math.min(totalPages, p + 1))}>
                  Next <ChevronRight size={15} strokeWidth={1.85} />
                </Button>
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

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => !busyDelete && setConfirmDelete(null)}
        onConfirm={performDelete}
        title={confirmDelete?.bulk ? `Delete ${confirmDelete.bulk.length} links?` : 'Delete short link?'}
        description={
          confirmDelete?.bulk
            ? `${confirmDelete.bulk.length} selected short links and all of their recorded clicks will be permanently deleted.`
            : confirmDelete
              ? `${confirmDelete.title} (/${confirmDelete.code}) and its ${confirmDelete.clicks} clicks will be permanently deleted. Redirects stop immediately.`
              : ''
        }
        confirmLabel={busyDelete ? 'Deleting…' : confirmDelete?.bulk ? 'Delete selected' : 'Delete link'}
        busy={busyDelete}
        error={deleteError}
      />
    </section>
  )
}

export { ManageLinksPage }
