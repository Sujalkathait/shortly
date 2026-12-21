import { buildSchema, graphql } from 'graphql'
import { json, fail, readBody } from '../../http/helpers.js'
import { NotFoundError, UnauthorizedError } from '../../shared/errors.js'

const schema = buildSchema(`
  type User { id: Int, name: String, email: String, tracking: Boolean, preview: Boolean }
  type Link { id: Int, title: String, url: String, code: String, label: String, clicks: Int, createdAt: String, shortUrl: String }
  type Analytics { totalUrls: Int, totalClicks: Int, clicksInRange: Int }
  type Query {
    me: User
    links: [Link]
    link(code: String!): Link
    analytics(days: Int): Analytics
    health: String
  }
  type Mutation {
    createLink(url: String!, alias: String, label: String): Link
    deleteLink(id: Int!): Boolean
  }
`)

/** GraphQL HTTP handler delegating all operations to application services. */
export function createGraphqlHandler({ authService, accountService, linksService, analyticsService }) {
  return async function handleGraphql(req, res) {
    if (req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
      })
      return res.end(`<!doctype html><title>Shortly GraphQL</title>
        <body style="font-family:system-ui;background:#0b0f14;color:#eef2f7;padding:24px">
        <h1>Shortly GraphQL</h1>
        <p>POST queries to <code>/graphql</code> with a Bearer token.</p>
        <pre>{
  me { name email }
  links { title code clicks }
  analytics(days: 7) { totalClicks clicksInRange }
}</pre></body>`)
    }

    let body
    try { body = await readBody(req) } catch (e) { return fail(res, 400, e.message) }
    if (!body.query || typeof body.query !== 'string') return fail(res, 400, 'GraphQL query is required.')
    if (body.query.length > 4096) return fail(res, 400, 'GraphQL query is too large.')
    // Basic nesting-depth guard against GraphQL DoS attacks.
    let depth = 0
    for (const ch of body.query) {
      if (ch === '{' && ++depth > 5) return fail(res, 400, 'GraphQL query is too deeply nested.')
      if (ch === '}') depth = Math.max(0, depth - 1)
    }

    const auth = await authService.authenticateHeader(req.headers.authorization)
    const requireAuth = () => {
      if (!auth) throw new UnauthorizedError('Unauthorized. Send a Bearer token.')
      return auth.user
    }

    const root = {
      health: () => 'ok',
      me: () => {
        const pub = accountService.getProfile(requireAuth())
        return { ...pub, tracking: pub.preferences.tracking, preview: pub.preferences.preview }
      },
      links: () => linksService.listForUser(requireAuth().id),
      link: ({ code }) => linksService.findByCodeForUser(requireAuth().id, code),
      analytics: ({ days = 7 }) => analyticsService.summary(requireAuth().id, days),
      createLink: ({ url, alias, label }) => {
        const user = requireAuth()
        const normalizedUrl = url && !String(url).startsWith('http') ? `https://${url}` : url
        return linksService.createLink(user.id, { url: normalizedUrl, alias, label })
      },
      deleteLink: async ({ id }) => {
        const user = requireAuth()
        try {
          await linksService.deleteLink(user.id, id)
          return true
        } catch (err) {
          if (err instanceof NotFoundError) return false
          throw err
        }
      },
    }

    const result = await graphql({
      schema,
      source: body.query,
      rootValue: root,
      variableValues: body.variables || {},
    })
    return json(res, result.errors ? 400 : 200, result)
  }
}
