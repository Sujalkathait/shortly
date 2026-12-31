import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { RESERVED_APP_PATHS, proxyNodeRequest } from './src/lib/proxyCore.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DIST_DIR = join(__dirname, 'dist')
const PORT = Number(process.env.PORT || 3000)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'Cross-Origin-Opener-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

function serveFile(res, filePath) {
  const ext = extname(filePath)
  const isImmutable = filePath.includes(`${join('dist', 'assets')}`)
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': isImmutable ? 'public, max-age=31536000, immutable' : 'no-cache',
  })
  createReadStream(filePath).pipe(res)
}

createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost')
  const pathname = url.pathname

  if (pathname.startsWith('/api/')) {
    return proxyNodeRequest(req, res, `${pathname}${url.search}`)
  }

  const trimmed = pathname.slice(1)
  if (
    req.method === 'GET' &&
    trimmed &&
    !trimmed.includes('/') &&
    !trimmed.includes('.') &&
    !RESERVED_APP_PATHS.has(trimmed.toLowerCase()) &&
    /^[A-Za-z0-9_-]{3,64}$/.test(trimmed)
  ) {
    return proxyNodeRequest(req, res, `${pathname}${url.search}`)
  }

  const rel = pathname === '/' || pathname === '/login' || pathname === '/signup' ? 'index.html' : pathname.slice(1)
  const candidate = normalize(join(DIST_DIR, rel))
  if (candidate.startsWith(DIST_DIR) && existsSync(candidate) && statSync(candidate).isFile()) {
    return serveFile(res, candidate)
  }

  const fallback = join(DIST_DIR, 'index.html')
  if (existsSync(fallback)) return serveFile(res, fallback)

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('Run npm run build first.')
}).listen(PORT, '0.0.0.0', () => {
  console.log(`Shortly frontend running on http://localhost:${PORT}`)
})
