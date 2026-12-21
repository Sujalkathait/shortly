import { TooManyRequestsError } from '../../shared/errors.js'
import { json, readBody } from '../../http/helpers.js'

/** HTTP controller for /api/auth/* endpoints. */
export function createAuthRoutes({ authService, rateLimited }) {
  return async function handleAuthRoutes(req, res, path) {
    if (!path.startsWith('/api/auth/')) return false
    if (path !== '/api/auth/logout' && rateLimited(req)) throw new TooManyRequestsError()

    const userAgent = req.headers['user-agent'] || ''

    if (path === '/api/auth/signup' && req.method === 'POST') {
      const body = await readBody(req)
      const result = await authService.signup({ ...body, userAgent })
      json(res, 201, result)
      return true
    }
    if (path === '/api/auth/login' && req.method === 'POST') {
      const body = await readBody(req)
      const result = await authService.login({ ...body, userAgent })
      json(res, 200, result)
      return true
    }
    if (path === '/api/auth/demo' && req.method === 'POST') {
      const result = await authService.demoLogin({ userAgent })
      json(res, 200, result)
      return true
    }
    if (path === '/api/auth/forgot' && req.method === 'POST') {
      const body = await readBody(req)
      const result = await authService.forgotPassword(body.email)
      json(res, 200, result)
      return true
    }
    if (path === '/api/auth/reset' && req.method === 'POST') {
      const body = await readBody(req)
      const result = await authService.resetPassword(body)
      json(res, 200, result)
      return true
    }
    return false
  }
}
