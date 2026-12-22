import { proxyToBackend } from '@/lib/backendProxy'

export const dynamic = 'force-dynamic'

const SKIP_PATHS = new Set([
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
  'manifest.webmanifest',
  'opengraph-image',
  'twitter-image',
  'apple-icon',
  '_next',
])

export async function GET(req, { params }) {
  const { code } = await params
  if (
    !code ||
    code.length > 64 ||
    code.includes('.') ||
    code.includes('/') ||
    code.includes('\\') ||
    code.includes('\0') ||
    SKIP_PATHS.has(code.toLowerCase())
  ) {
    return Response.json({ error: 'Not found.' }, { status: 404 })
  }
  return proxyToBackend(req, `/${encodeURIComponent(code)}`)
}
