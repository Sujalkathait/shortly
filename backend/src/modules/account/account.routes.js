import { json, readBody } from '../../http/helpers.js'

/** HTTP controller for /api/me* endpoints. */
export function createAccountRoutes({ accountService }) {
  return async function handleAccountRoutes(req, res, path, auth) {
    if (path === '/api/me' && req.method === 'GET') {
      json(res, 200, { user: accountService.getProfile(auth.user) })
      return true
    }
    if (path === '/api/me' && req.method === 'PATCH') {
      const body = await readBody(req)
      const user = await accountService.updateProfile(auth.user, body)
      json(res, 200, { user })
      return true
    }
    if (path === '/api/me' && req.method === 'DELETE') {
      let body = {}
      try { body = await readBody(req) } catch { body = {} }
      const result = await accountService.deleteAccount(auth.user, body.password)
      json(res, 200, result)
      return true
    }
    if (path === '/api/me/change-password' && req.method === 'POST') {
      const body = await readBody(req)
      const result = await accountService.changePassword(auth.user, auth.sessionId, body)
      json(res, 200, result)
      return true
    }
    if (path === '/api/me/preferences' && req.method === 'PATCH') {
      const body = await readBody(req)
      const preferences = await accountService.updatePreferences(auth.user, body)
      json(res, 200, { preferences })
      return true
    }
    if (path === '/api/me/sessions' && req.method === 'GET') {
      const sessions = await accountService.listSessions(auth.user.id, auth.sessionId)
      json(res, 200, { sessions })
      return true
    }
    if (path === '/api/me/sessions' && req.method === 'DELETE') {
      const result = await accountService.revokeOtherSessions(auth.user.id, auth.sessionId)
      json(res, 200, result)
      return true
    }
    const sessionMatch = path.match(/^\/api\/me\/sessions\/(\d+)$/)
    if (sessionMatch && req.method === 'DELETE') {
      const result = await accountService.revokeSession(auth.user.id, Number(sessionMatch[1]))
      json(res, 200, result)
      return true
    }
    return false
  }
}
