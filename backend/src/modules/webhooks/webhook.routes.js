import { json, readBody } from '../../http/helpers.js'

/** HTTP controller for /api/webhooks* endpoints. */
export function createWebhookRoutes({ webhookService }) {
  return async function handleWebhookRoutes(req, res, path, auth) {
    if (path === '/api/webhooks' && req.method === 'GET') {
      const webhooks = await webhookService.listForUser(auth.user.id)
      json(res, 200, { webhooks })
      return true
    }
    if (path === '/api/webhooks' && req.method === 'POST') {
      const body = await readBody(req)
      const result = await webhookService.register(auth.user.id, body)
      json(res, 201, result)
      return true
    }
    const match = path.match(/^\/api\/webhooks\/(\d+)$/)
    if (match && req.method === 'DELETE') {
      const result = await webhookService.remove(auth.user.id, Number(match[1]))
      json(res, 200, result)
      return true
    }
    return false
  }
}
