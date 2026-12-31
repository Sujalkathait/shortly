import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Check, Copy, ExternalLink, Link2, UploadCloud } from 'lucide-react'
import { Button } from '../../components/ui/Button.jsx'
import { FormField, Input } from '../../components/ui/Field.jsx'
import { FileDropzone } from '../../components/ui/FileDropzone.jsx'
import { useGsapScope } from '../../lib/gsap.js'
import { normalizeLink } from '../../lib/format.js'
import { createLinkSchema, parseHttpUrl } from '../../lib/validation.js'
import { api } from '../../services/api.js'

function parseUrlsFromText(text) {
  const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const items = []
  for (const line of lines) {
    const cols = line.split(',').map(c => c.replace(/^"|"$/g, '').trim())
    if (cols[0]?.toLowerCase() === 'title' && cols[1]?.toLowerCase().includes('short')) continue
    const rawUrl = cols.find(c => /^https?:\/\//i.test(c)) || cols[0]
    const href = parseHttpUrl(rawUrl)
    if (!href) continue
    items.push({
      url: href,
      title: cols.length >= 2 && cols[0] !== rawUrl ? cols[0].slice(0, 80) : undefined,
      label: cols[5]?.slice(0, 40) || undefined,
    })
  }
  return items.slice(0, 25)
}

function CreateLinkPage({ links, setLinks, copy, shortUrl, go, goBack, setToast }) {
  const cardRef = useRef(null)
  const [serverError, setServerError] = useState('')
  const [created, setCreated] = useState(null)
  const [showBulk, setShowBulk] = useState(false)
  const [parsedRows, setParsedRows] = useState([])
  const [bulkProgress, setBulkProgress] = useState(null)
  const [bulkBusy, setBulkBusy] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createLinkSchema),
    defaultValues: { url: '', alias: '', title: '', label: '' },
  })

  const onSubmit = async values => {
    setServerError('')
    const href = parseHttpUrl(values.url)
    if (!href) return setServerError('Enter a valid website URL, e.g. https://example.com')

    try {
      const data = await api.createLink({
        url: href,
        alias: values.alias?.trim() || undefined,
        title: values.title?.trim() || undefined,
        label: values.label?.trim() || undefined,
      })
      const link = normalizeLink(data.link)
      setLinks(prev => [link, ...prev])
      reset({ url: '', alias: '', title: '', label: '' })
      setCreated(link)
      setToast?.('Short link created')
    } catch (err) {
      setServerError(err.message)
    }
  }

  const handleBulkFiles = async files => {
    const file = files?.[0]
    if (!file) return
    const text = await file.text()
    const rows = parseUrlsFromText(text)
    setParsedRows(rows)
    setBulkProgress(null)
    if (!rows.length) {
      setToast?.('No valid http:// or https:// URLs found in file', 'error')
    }
  }

  const runBulkImport = async () => {
    if (!parsedRows.length || bulkBusy) return
    setBulkBusy(true)
    setBulkProgress(0)
    const createdBatch = []
    let failed = 0
    for (let i = 0; i < parsedRows.length; i++) {
      try {
        const res = await api.createLink(parsedRows[i])
        createdBatch.push(normalizeLink(res.link))
      } catch {
        failed++
      }
      setBulkProgress(Math.round(((i + 1) / parsedRows.length) * 100))
    }
    if (createdBatch.length) {
      setLinks(prev => [...createdBatch, ...prev])
    }
    setToast?.(
      failed
        ? `Imported ${createdBatch.length} links (${failed} skipped)`
        : `Imported ${createdBatch.length} short links`,
      createdBatch.length ? 'success' : 'error',
    )
    setParsedRows([])
    setBulkBusy(false)
  }

  useGsapScope(cardRef, gsap => {
    gsap.fromTo(cardRef.current, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'transform,opacity' })
  }, [])

  return (
    <div className="create-stack">
      <section ref={cardRef} className="card create-card create-single">
        <button type="button" className="back-btn" onClick={goBack}>
          <ArrowLeft size={16} strokeWidth={1.85} /> Back
        </button>
        <h1 className="page-title" style={{ marginTop: '8px' }}>Create Short URL</h1>
        <p className="muted">Paste any destination URL and optionally add a custom alias or label.</p>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FormField label="Destination URL" error={errors.url?.message}>
            <Input
              icon={Link2}
              placeholder="https://example.com/very/long/url"
              inputMode="url"
              autoFocus
              error={errors.url?.message}
              {...register('url')}
            />
          </FormField>

          <FormField
            label="Custom Alias"
            optional
            hint="3–24 characters using letters, numbers, hyphens, or underscores."
            error={errors.alias?.message}
          >
            <Input prefix="/" placeholder="my-link" error={errors.alias?.message} {...register('alias')} />
          </FormField>

          <div className="form-two">
            <FormField label="Title" optional error={errors.title?.message}>
              <Input placeholder="e.g. Launch blog post" maxLength={80} error={errors.title?.message} {...register('title')} />
            </FormField>
            <FormField label="Label" optional error={errors.label?.message}>
              <Input placeholder="e.g. Work" maxLength={40} error={errors.label?.message} {...register('label')} />
            </FormField>
          </div>

          {serverError && <p className="error" role="alert">{serverError}</p>}

          {created && (
            <div className="created-box" role="status">
              <p className="created-head"><Check size={16} strokeWidth={2.2} /> Short link ready</p>
              <div className="created-row">
                <input readOnly value={shortUrl(created)} aria-label="Your short link" onFocus={e => e.target.select()} />
                <Button variant="primary" onClick={() => copy(shortUrl(created))}>
                  <Copy size={15} strokeWidth={1.85} /> Copy
                </Button>
                <a className="btn-ghost" href={shortUrl(created)} target="_blank" rel="noreferrer">
                  <ExternalLink size={15} strokeWidth={1.85} /> Open
                </a>
              </div>
              <button type="button" className="link-btn" onClick={() => go('manage')} style={{ marginTop: '8px' }}>
                View all links →
              </button>
            </div>
          )}

          <Button variant="primary" size="lg" type="submit" loading={isSubmitting}>
            {!isSubmitting && <Link2 size={17} strokeWidth={1.85} />}
            {isSubmitting ? 'Shortening…' : 'Shorten URL'}
          </Button>
        </form>
      </section>

      <section className="card create-single">
        <div className="card-head" style={{ marginBottom: showBulk ? '12px' : 0 }}>
          <div>
            <h2><UploadCloud size={17} strokeWidth={1.85} /> Bulk import from CSV or TXT</h2>
            <p className="muted small" style={{ margin: '4px 0 0' }}>
              Upload a list of URLs (max 25 rows per batch) to shorten them at once.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setShowBulk(v => !v)}>
            {showBulk ? 'Hide' : 'Import file'}
          </Button>
        </div>

        {showBulk && (
          <div>
            <FileDropzone
              title="Drop a .csv or .txt file of URLs here, or click to browse"
              hint="CSV or TXT up to 256 KB"
              progress={bulkProgress}
              onFilesAccepted={handleBulkFiles}
            />
            {parsedRows.length > 0 && (
              <div className="bulk-summary">
                <span className="small">Ready to import <strong>{parsedRows.length}</strong> valid URLs</span>
                <Button variant="primary" size="sm" loading={bulkBusy} onClick={runBulkImport}>
                  {bulkBusy ? 'Importing…' : `Create ${parsedRows.length} links`}
                </Button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

export { CreateLinkPage }
