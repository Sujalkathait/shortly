import { useState } from 'react'
import { motion } from 'motion/react'
import { Check, Copy, Link2 } from 'lucide-react'
import { normalizeLink } from '../../lib/format.js'
import { api, getApiBase } from '../../services/api.js'

function CreateLinkPage({ links, setLinks, backend, copy, shortUrl, go }) {
  const [url, setUrl] = useState('')
  const [alias, setAlias] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState(null)

  const submit = async e => {
    e.preventDefault()
    let parsed
    try { parsed = new URL(url.startsWith('http') ? url : `https://${url}`) } catch { return setError('Enter a valid URL, e.g. https://example.com') }
    if (!parsed.hostname.includes('.')) return setError('Enter a valid URL, e.g. https://example.com')
    if (alias && !/^[a-zA-Z0-9-_]{3,24}$/.test(alias)) return setError('Custom alias: 3–24 letters, numbers, - or _.')
    if (!backend && alias && links.some(l => l.code.toLowerCase() === alias.toLowerCase())) return setError(`Alias “${alias}” is already taken. Try another.`)
    setError(''); setBusy(true)
    try {
      let link
      if (backend) {
        const data = await api.createLink({ url: parsed.href, alias: alias || undefined, label: label || undefined })
        link = normalizeLink(data.link)
      } else {
        await new Promise(r => setTimeout(r, 450))
        const code = alias || Array.from({ length: 7 }, () => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 62)]).join('')
        const host = parsed.hostname.replace(/^www\./, '')
        link = {
          id: Date.now(), title: host.split('.')[0].replace(/^\w/, c => c.toUpperCase()), url: parsed.href,
          code, clicks: 0, created: 'Just now', label: label || 'General', favicon: host[0].toUpperCase(), color: '#94a3b8',
        }
      }
      setLinks([link, ...links]); setUrl(''); setAlias(''); setLabel(''); setCreated(link)
    } catch (err) { setError(err.message) }
    setBusy(false)
  }
  return (
    <div className="create-grid">
      <section className="card create-card">
        <h1 className="page-title">Create Short URL</h1>
        <p className="muted">Paste a long URL to make it short</p>
        <form onSubmit={submit} noValidate>
          <label className="form-label">Long URL
            <span className="field"><Link2 size={17} /><input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://example.com" inputMode="url" autoFocus /></span>
          </label>
          <label className="form-label">Custom Alias <span className="muted">(optional)</span>
            <span className="field"><span className="prefix">{(() => { try { const b = getApiBase(); return b ? `${new URL(b).host}/` : '/' } catch { return '/' } })()}</span><input value={alias} onChange={e => setAlias(e.target.value)} placeholder="e.g. mylink" /></span>
          </label>
          <label className="form-label">Label <span className="muted">(optional)</span>
            <span className="field"><input value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Work" /></span>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          {created && (
            <div className="created-box" role="status">
              <p className="created-head"><Check size={16} /> Your short link is ready</p>
              <div className="created-row">
                <input readOnly value={shortUrl(created)} aria-label="Your short link" onFocus={e => e.target.select()} />
                <button type="button" className="btn-primary" onClick={() => copy(shortUrl(created))}><Copy size={15} /> Copy</button>
              </div>
              <button type="button" className="link-btn" onClick={() => go('manage')}>View in Manage Links →</button>
            </div>
          )}
          <motion.button className="btn-primary big" whileTap={{ scale: .985 }} disabled={busy}>
            <Link2 size={17} /> {busy ? 'Shortening…' : 'Shorten URL'}
          </motion.button>
        </form>
      </section>
      <section className="card create-side">
        <h2>Before you shorten</h2>
        <ul>
          <li>Custom aliases are first-come, first-served — if yours is taken, you'll see an error here.</li>
          <li>Labels are private. They only help you organise links in Manage Links.</li>
          <li>Clicks are counted when someone opens the short link, not when you copy it.</li>
          <li>You can delete a link any time; the short URL stops working immediately.</li>
        </ul>
        <button className="btn-ghost" onClick={() => go('manage')}>See my links</button>
      </section>
    </div>
  )
}

export { CreateLinkPage }
