import { RESERVED_CODES } from '../shared/validate.js'
import { TooManyRequestsError, UnauthorizedError, ValidationError } from '../shared/errors.js'
import { applySecurityHeaders, createRateLimiter, fail, handleRouteError, json } from './helpers.js'

/** HTTP request pipeline: security headers -> CORS -> traversal guard -> rate limit -> routes. */
export function createRouter({
  db,
  cache,
  ready,
  corsOrigin,
  authService,
  authRoutes,
  protectedRoutes,
  redirectRoutes,
  graphqlHandler,
  globalRateLimited = createRateLimiter(180, 60_000),
}) {
  return async function handler(req, res) {
    applySecurityHeaders(res, corsOrigin)
    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      return res.end()
    }

    const rawUrl = req.url || '/'
    if (rawUrl.length > 2048 || rawUrl.includes('\0') || rawUrl.includes('\\')) {
      return fail(res, 400, 'Invalid request URL.')
    }

    const url = new URL(rawUrl, 'http://localhost')
    const path = url.pathname

    // Block directory traversal attempts (e.g. /../, /%2e%2e/)
    if (path.includes('..') || /%2e%2e|%5c|%00/i.test(rawUrl)) {
      return fail(res, 400, 'Invalid request path.')
    }

    try {
      if (globalRateLimited(req)) throw new TooManyRequestsError('Too many requests. Please slow down.')
      await ready

      if (path === '/' && req.method === 'GET') {
        return json(res, 200, {
          ok: true,
          service: 'shortly-api',
          message: 'Shortly API is running.',
          health: '/api/health',
          graphql: '/graphql',
        })
      }

      if (path === '/graphql') return await graphqlHandler(req, res)

      if (path === '/api/health' && req.method === 'GET') {
        return json(res, 200, {
          ok: true,
          service: 'shortly-api',
          database: db.kind,
          cache: cache.kind,
          graphql: '/graphql',
        })
      }

      if (path.startsWith('/api/')) {
        if (await authRoutes(req, res, path)) return

        const auth = await authService.authenticateHeader(req.headers.authorization)
        if (!auth) throw new UnauthorizedError('Please log in again.')

        if (path === '/api/auth/logout' && req.method === 'POST') {
          return json(res, 200, await authService.logout(auth.sessionId))
        }

        for (const handle of protectedRoutes) {
          if (await handle(req, res, path, auth, url)) return
        }
        return fail(res, 404, 'Not found.')
      }

      let code
      try { code = decodeURIComponent(path.slice(1)) } catch { throw new ValidationError('Invalid short code.') }
      if (
        req.method === 'GET' &&
        code &&
        !code.includes('/') &&
        !code.includes('.') &&
        !code.includes('\\') &&
        !RESERVED_CODES.has(code.toLowerCase())
      ) {
        return await redirectRoutes(req, res, code)
      }

      return fail(res, 404, 'Not found.')
    } catch (err) {
      return handleRouteError(res, err)
    }
  }
}
