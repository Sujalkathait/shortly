import { useRef, useState } from 'react'
import { ArrowLeft, Check, Copy, ExternalLink, Link2 } from 'lucide-react'
import { Spinner } from '../../components/Loaders.jsx'
import { useGsapScope } from '../../lib/gsap.js'
import { normalizeLink } from '../../lib/format.js'
import { api } from '../../services/api.js'

function CreateLinkPage({ links, setLinks, copy, shortUrl, go, goBack }) {
  const cardRef = useRef(null)
  const [url, setUrl] = useState('')
  const [alias, setAlias] = useState('')
  const [title, setTitle] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState(null)

  const submit = async e => {
    e.preventDefault()
    const trimmed = url.trim()
    if (!trimmed) return setError('Please paste a URL to shorten, e.g. https://example.com')
    let parsed
    try {
      parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
    } catch {
      return setError('Please enter a valid website URL, e.g. https://example.com')
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) {
      return setError('Please enter a valid website URL, e.g. https://example.com')
    }
    if (alias && !/^[a-zA-Z0-9-_]{3,24}$/.test(alias.trim())) {
      return setError('Custom alias must be 3–24 characters using letters, numbers, - or _.')
    }
    setError('')
    setBusy(true)
    try {
      const data = await api.createLink({
        url: parsed.href,
        alias: alias.trim() || undefined,
        title: title.trim() || undefined,
        label: label.trim() || undefined,
      })
      const link = normalizeLink(data.link)
      setLinks([link, ...links])
      setUrl('')
      setAlias('')
      setTitle('')
      setLabel('')
      setCreated(link)
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  useGsapScope(cardRef, gsap => {
    gsap.fromTo(cardRef.current, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'transform,opacity' })
  }, [])

  return (
    <section ref={cardRef} className="card create-card create-single">
      <button type="button" className="back-btn" onClick={goBack}>
        <ArrowLeft size={16} strokeWidth={1.85} /> Back
      </button>
      <h1 className="page-title" style={{ marginTop: '8px' }}>Create Short URL</h1>
      <p className="muted">Paste any destination URL and optionally add a custom alias or label.</p>
      <form onSubmit={submit} noValidate>
        <label className="form-label">Destination URL
          <span className="field">
            <Link2 size={17} strokeWidth={1.85} />
            <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://example.com/very/long/url" inputMode="url" autoFocus />
          </span>
        </label>
        <label className="form-label">Custom Alias <span className="muted">(optional)</span>
          <span className="field">
            <span className="prefix">/</span>
            <input value={alias} onChange={e => setAlias(e.target.value)} placeholder="my-link" />
          </span>
          <span className="muted small field-note">3–24 characters using letters, numbers, hyphens, or underscores.</span>
        </label>
        <div className="form-two">
          <label className="form-label">Title <span className="muted">(optional)</span>
            <span className="field">
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Launch blog post" maxLength={80} />
            </span>
          </label>
          <label className="form-label">Label <span className="muted">(optional)</span>
            <span className="field">
              <input value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Work" maxLength={40} />
            </span>
          </label>
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        {created && (
          <div className="created-box" role="status">
            <p className="created-head"><Check size={16} strokeWidth={2.2} /> Short link ready</p>
            <div className="created-row">
              <input readOnly value={shortUrl(created)} aria-label="Your short link" onFocus={e => e.target.select()} />
              <button type="button" className="btn-primary" onClick={() => copy(shortUrl(created))}>
                <Copy size={15} strokeWidth={1.85} /> Copy
              </button>
              <a className="btn-ghost" href={shortUrl(created)} target="_blank" rel="noreferrer">
                <ExternalLink size={15} strokeWidth={1.85} /> Open
              </a>
            </div>
            <button type="button" className="link-btn" onClick={() => go('manage')} style={{ marginTop: '10px' }}>
              View all links →
            </button>
          </div>
        )}

        <button className="btn-primary big" type="submit" disabled={busy}>
          {busy ? <Spinner size={16} label="Shortening URL" /> : <Link2 size={17} strokeWidth={1.85} />}
          {busy ? 'Shortening…' : 'Shorten URL'}
        </button>
      </form>
    </section>
  )
}

export { CreateLinkPage }
