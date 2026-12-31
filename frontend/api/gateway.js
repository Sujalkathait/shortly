import { RESERVED_APP_PATHS, proxyNodeRequest } from '../src/lib/proxyCore.js'

export default async function handler(req, res) {
  const incoming = new URL(req.url || '/', 'http://localhost')
  const explicitTarget = incoming.searchParams.get('__path')
  let targetPath = explicitTarget || incoming.pathname

  if (explicitTarget) {
    incoming.searchParams.delete('__path')
  }

  if (!targetPath.startsWith('/')) {
    targetPath = `/${targetPath}`
  }

  const trimmed = targetPath.slice(1).toLowerCase()
  if (
    !targetPath.startsWith('/api/') &&
    (RESERVED_APP_PATHS.has(trimmed) || targetPath.includes('.'))
  ) {
    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' })
    return res.end(JSON.stringify({ error: 'Not found.' }))
  }

  const qs = incoming.searchParams.toString()
  return proxyNodeRequest(req, res, qs ? `${targetPath}?${qs}` : targetPath)
}
