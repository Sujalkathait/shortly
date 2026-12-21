import { proxyToBackend } from '@/lib/backendProxy'

export const dynamic = 'force-dynamic'

async function handle(req, { params }) {
  const { path } = await params
  const joined = Array.isArray(path) ? path.map(encodeURIComponent).join('/') : ''
  return proxyToBackend(req, `/api/${joined}`)
}

export const GET = handle
export const POST = handle
export const PATCH = handle
export const PUT = handle
export const DELETE = handle
export const OPTIONS = handle
