import { json, readBody } from '../../http/helpers.js'

/** HTTP controller for /api/links* and /api/export.csv. */
export function createLinksRoutes({ linksService }) {
  return async function handleLinksRoutes(req, res, path, auth) {
    if (path === '/api/links' && req.method === 'GET') {
      const links = await linksService.listForUser(auth.user.id)
      json(res, 200, { links })
      return true
    }
    if (path === '/api/links' && req.method === 'POST') {
      const body = await readBody(req)
      const link = await linksService.createLink(auth.user.id, body)
      json(res, 201, { link })
      return true
    }
    const linkMatch = path.match(/^\/api\/links\/(\d+)$/)
    if (linkMatch && req.method === 'DELETE') {
      const result = await linksService.deleteLink(auth.user.id, Number(linkMatch[1]))
      json(res, 200, result)
      return true
    }
    if (path === '/api/export.csv' && req.method === 'GET') {
      const csv = await linksService.exportCsv(auth.user.id)
      res.writeHead(200, {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="shortly-links.csv"',
      })
      res.end(csv)
      return true
    }
    return false
  }
}
