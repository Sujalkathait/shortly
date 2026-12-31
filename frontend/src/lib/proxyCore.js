// Server-only Node HTTP proxy helper: keeps BACKEND_URL hidden from browsers
// across Vite dev/preview, Vercel Serverless Functions, and standalone Node preview.

const MAX_BODY_BYTES = 64 * 1024
const FORWARD_REQ_HEADERS = ['authorization', 'content-type', 'user-agent', 'referer', 'x-forwarded-for']
const FORWARD_RES_HEADERS = ['content-type', 'content-disposition', 'location', 'cache-control']

export const RESERVED_APP_PATHS = new Set([
  '',
  'login',
  'signup',
  'og-image.png',
  'apple-touch-icon.png',
  'icon.svg',
  'manifest.webmanifest',
  'robots.txt',
  'favicon.ico',
])

export function getBackendOrigin(env = process.env) {
  const url = env.BACKEND_URL || env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000'
  return url.replace(/\/$/, '')
}

export function isUnsafePath(rawPath) {
  return (
    !rawPath ||
    rawPath.length > 2048 ||
    rawPath.includes('..') ||
    rawPath.includes('\\') ||
    rawPath.includes('\0') ||
    /%2e%2e|%5c|%00/i.test(rawPath)
  )
}

function readNodeRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', chunk => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(chunks.length ? Buffer.concat(chunks) : undefined))
    req.on('error', reject)
  })
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
  })
  res.end(JSON.stringify(data))
}

export async function proxyNodeRequest(req, res, targetPathAndQuery, env = process.env) {
  if (isUnsafePath(targetPathAndQuery)) {
    return sendJson(res, 400, { error: 'Invalid request path.' })
  }

  const contentLength = Number(req.headers['content-length'] || 0)
  if (contentLength > MAX_BODY_BYTES) {
    return sendJson(res, 413, { error: 'Request body too large' })
  }

  const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(req.method || 'GET')
  let body
  if (hasBody) {
    try {
      if (req.body !== undefined) {
        body = Buffer.isBuffer(req.body)
          ? req.body
          : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body))
      } else {
        body = await readNodeRequestBody(req)
      }
      if (body && body.length > MAX_BODY_BYTES) {
        return sendJson(res, 413, { error: 'Request body too large' })
      }
    } catch (err) {
      return sendJson(res, err.statusCode || 400, { error: err.message || 'Invalid request body.' })
    }
  }

  const headers = {}
  for (const name of FORWARD_REQ_HEADERS) {
    const val = req.headers[name]
    if (val) headers[name] = Array.isArray(val) ? val.join(', ') : String(val)
  }

  const targetUrl = `${getBackendOrigin(env)}${targetPathAndQuery}`

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: hasBody && body && body.length > 0 ? body : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(25000),
    })

    const outHeaders = {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    }
    for (const name of FORWARD_RES_HEADERS) {
      const val = upstream.headers.get(name)
      if (val) outHeaders[name] = val
    }

    const buf = Buffer.from(await upstream.arrayBuffer())
    res.writeHead(upstream.status, outHeaders)
    res.end(buf)
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError'
    sendJson(res, isTimeout ? 504 : 502, {
      error: isTimeout
        ? 'The server took too long to respond. It may be waking up — please try again in a few seconds.'
        : 'Service is temporarily unavailable. Please try again in a moment.',
    })
  }
}
