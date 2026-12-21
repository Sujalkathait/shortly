import { RESERVED_CODES } from '../shared/validate.js'
import { UnauthorizedError } from '../shared/errors.js'
import { fail, handleRouteError, json } from './helpers.js'

/** HTTP request pipeline: security headers -> CORS -> GraphQL / REST / Redirect -> 404. */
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
}) {
  return async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', corsOrigin)
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      return res.end()
    }

    const url = new URL(req.url, 'http://localhost')
    const path = url.pathname

    try {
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

      const code = decodeURIComponent(path.slice(1))
      if (req.method === 'GET' && code && !code.includes('/') && !code.includes('.') && !RESERVED_CODES.has(code.toLowerCase())) {
        return await redirectRoutes(req, res, code)
      }

      return fail(res, 404, 'Not found.')
    } catch (err) {
      return handleRouteError(res, err)
    }
  }
}
