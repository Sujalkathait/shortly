// Server-only proxy helper: keeps BACKEND_URL hidden from the browser.
export function getBackendOrigin() {
  const url = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
  return url.replace(/\/$/, '')
}

const MAX_PROXY_BODY_BYTES = 64 * 1024
const FORWARD_REQ_HEADERS = ['authorization', 'content-type', 'user-agent', 'referer', 'x-forwarded-for']
const FORWARD_RES_HEADERS = ['content-type', 'content-disposition', 'location', 'cache-control']

export async function proxyToBackend(req, targetPath) {
  const contentLength = Number(req.headers.get('content-length') || 0)
  if (contentLength > MAX_PROXY_BODY_BYTES) {
    return Response.json({ error: 'Request body too large' }, { status: 413 })
  }

  const incomingUrl = new URL(req.url)
  const targetUrl = `${getBackendOrigin()}${targetPath}${incomingUrl.search}`

  const headers = new Headers()
  for (const name of FORWARD_REQ_HEADERS) {
    const value = req.headers.get(name)
    if (value) headers.set(name, value)
  }

  const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(req.method)
  const body = hasBody ? await req.arrayBuffer() : undefined
  if (body && body.byteLength > MAX_PROXY_BODY_BYTES) {
    return Response.json({ error: 'Request body too large' }, { status: 413 })
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: hasBody && body && body.byteLength > 0 ? body : undefined,
      redirect: 'manual',
      cache: 'no-store',
    })

    const resHeaders = new Headers()
    for (const name of FORWARD_RES_HEADERS) {
      const value = upstream.headers.get(name)
      if (value) resHeaders.set(name, value)
    }
    resHeaders.set('X-Content-Type-Options', 'nosniff')
    resHeaders.set('X-Frame-Options', 'DENY')
    resHeaders.set('Referrer-Policy', 'no-referrer')

    return new Response(upstream.body, {
      status: upstream.status,
      headers: resHeaders,
    })
  } catch {
    return Response.json(
      { error: 'Service is temporarily unavailable. Please try again.' },
      { status: 502 },
    )
  }
}
