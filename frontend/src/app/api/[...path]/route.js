import { proxyToBackend } from '@/lib/backendProxy'

export const dynamic = 'force-dynamic'

function isSafeSegment(seg) {
  if (!seg || seg === '.' || seg === '..') return false
  if (seg.includes('\\') || seg.includes('/') || seg.includes('\0')) return false
  if (/%2e%2e|%2f|%5c|%00/i.test(seg)) return false
  return true
}

async function handle(req, { params }) {
  const { path } = await params
  if (!Array.isArray(path) || path.length === 0 || !path.every(isSafeSegment)) {
    return Response.json({ error: 'Invalid API path.' }, { status: 400 })
  }
  const joined = path.map(encodeURIComponent).join('/')
  return proxyToBackend(req, `/api/${joined}`)
}

export const GET = handle
export const POST = handle
export const PATCH = handle
export const PUT = handle
export const DELETE = handle
export const OPTIONS = handle
