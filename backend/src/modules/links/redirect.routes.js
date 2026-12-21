import { parseUserAgent } from '../../shared/userAgent.js'

const escapeHtml = s =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const HTML_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
}

const isSafeRedirectUrl = raw => {
  try { return ['http:', 'https:'].includes(new URL(raw).protocol) } catch { return false }
}

/** Short-link redirect handler using cache-aside lookup and click recording. */
export function createRedirectRoutes({ linkRepo, clickRepo, cache, webhookService }) {
  return async function handleRedirect(req, res, code) {
    const cacheKey = `link:${code.toLowerCase()}`
    let link = await cache.get(cacheKey)
    if (!link) {
      link = await linkRepo.findRedirectTarget(code)
      if (link) await cache.set(cacheKey, link, 300)
    }

    if (!link || !isSafeRedirectUrl(link.url)) {
      res.writeHead(404, HTML_HEADERS)
      return res.end(`<!doctype html><title>Link not found · Shortly</title>
        <body style="font-family:system-ui;background:#0b0f14;color:#eef2f7;display:grid;place-items:center;min-height:100vh;margin:0">
        <main style="text-align:center"><h1>This short link doesn't exist</h1>
        <p style="color:#9fb0c4">It may have been deleted by its owner.</p></main>`)
    }

    if (link.tracking) {
      const { browser, os } = parseUserAgent(req.headers['user-agent'])
      const referrer = req.headers.referer || null
      await clickRepo.record({
        linkId: link.id,
        browser,
        os,
        referrer,
      })
      webhookService?.emit(link.user_id, 'click.recorded', {
        linkId: link.id,
        code: link.code,
        title: link.title,
        browser,
        os,
        referrer,
      }).catch(() => {})
    }

    if (link.preview) {
      res.writeHead(200, HTML_HEADERS)
      return res.end(`<!doctype html><title>${escapeHtml(link.title)} · Shortly</title>
        <body style="font-family:system-ui;background:#0b0f14;color:#eef2f7;display:grid;place-items:center;min-height:100vh;margin:0">
        <main style="max-width:420px;padding:24px;border:1px solid #2a3545;border-radius:12px;background:#131922">
        <p style="color:#9fb0c4;margin:0 0 6px">You're about to visit</p>
        <h1 style="margin:0 0 8px;font-size:22px">${escapeHtml(link.title)}</h1>
        <p style="color:#5eead4;word-break:break-all">${escapeHtml(link.url)}</p>
        <a href="${escapeHtml(link.url)}" rel="noopener noreferrer" style="display:inline-block;margin-top:14px;background:#0f766e;color:#fff;
          padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">Continue</a></main>`)
    }

    res.writeHead(302, { Location: link.url, 'Cache-Control': 'no-store' })
    res.end()
  }
}
