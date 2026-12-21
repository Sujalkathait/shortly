import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { createApp } from '../src/server.js'

let server, base
before(async () => {
  ;({ server } = createApp({ dbPath: ':memory:' }))
  await new Promise(resolve => server.listen(0, resolve))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => server.close())

const call = async (path, { method = 'GET', token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    redirect: 'manual',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { data = text }
  return { status: res.status, data, headers: res.headers }
}

test('root and health endpoints respond OK, demo endpoint removed', async () => {
  assert.equal((await call('/')).status, 200)
  assert.equal((await call('/api/health')).data.ok, true)
  const demo = await call('/api/auth/demo', { method: 'POST' })
  assert.equal(demo.status, 401)
})

test('signup starts empty, create link with alias, duplicate alias rejected, redirect counts click', async () => {
  const signup = await call('/api/auth/signup', {
    method: 'POST',
    body: { name: 'Test User', email: 'test@example.com', password: 'password123' },
  })
  assert.equal(signup.status, 201)
  const token = signup.data.token

  const initialLinks = await call('/api/links', { token })
  assert.equal(initialLinks.data.links.length, 0)

  const created = await call('/api/links', {
    method: 'POST',
    token,
    body: { url: 'https://example.com/some/long/page', alias: 'my-link', label: 'Work' },
  })
  assert.equal(created.status, 201)
  assert.equal(created.data.link.code, 'my-link')

  const dup = await call('/api/links', {
    method: 'POST',
    token,
    body: { url: 'https://example.org', alias: 'my-link' },
  })
  assert.equal(dup.status, 409)

  const bad = await call('/api/links', { method: 'POST', token, body: { url: 'javascript:alert(1)' } })
  assert.equal(bad.status, 400)

  const redirect = await fetch(`${base}/my-link`, {
    redirect: 'manual',
    headers: { 'User-Agent': 'Mozilla/5.0 Chrome/120 Windows' },
  })
  assert.equal(redirect.status, 302)
  assert.equal(redirect.headers.get('location'), 'https://example.com/some/long/page')

  const links = await call('/api/links', { token })
  assert.equal(links.data.links[0].clicks, 1)

  const analytics = await call('/api/analytics?days=7', { token })
  assert.equal(analytics.data.totalClicks, 1)
  assert.equal(analytics.data.trend.length, 7)

  const missing = await fetch(`${base}/nope-not-real`, { redirect: 'manual' })
  assert.equal(missing.status, 404)
})

test('GraphQL shares the same link and analytics services', async () => {
  const login = await call('/api/auth/login', {
    method: 'POST',
    body: { email: 'test@example.com', password: 'password123' },
  })
  const token = login.data.token
  const gql = await call('/graphql', {
    method: 'POST',
    token,
    body: { query: '{ me { name } links { code clicks } analytics(days: 7) { totalUrls totalClicks } }' },
  })
  assert.equal(gql.status, 200)
  assert.equal(gql.data.data.me.name, 'Test User')
  assert.equal(gql.data.data.analytics.totalClicks, 1)
})

test('login rejects wrong password; change password + sessions + delete account', async () => {
  const wrong = await call('/api/auth/login', {
    method: 'POST',
    body: { email: 'test@example.com', password: 'wrong-pass' },
  })
  assert.equal(wrong.status, 401)
  const login = await call('/api/auth/login', {
    method: 'POST',
    body: { email: 'test@example.com', password: 'password123' },
  })
  const token = login.data.token

  const badChange = await call('/api/me/change-password', {
    method: 'POST',
    token,
    body: { currentPassword: 'nope-nope', newPassword: 'newpassword456' },
  })
  assert.equal(badChange.status, 401)
  const changed = await call('/api/me/change-password', {
    method: 'POST',
    token,
    body: { currentPassword: 'password123', newPassword: 'newpassword456' },
  })
  assert.equal(changed.status, 200)

  const sessions = await call('/api/me/sessions', { token })
  assert.ok(sessions.data.sessions.some(s => s.current))

  const csv = await call('/api/export.csv', { token })
  assert.match(String(csv.data), /my-link/)

  const deleted = await call('/api/me', { method: 'DELETE', token })
  assert.equal(deleted.status, 200)
  const afterDelete = await call('/api/me', { token })
  assert.equal(afterDelete.status, 401)
  const goneRedirect = await fetch(`${base}/my-link`, { redirect: 'manual' })
  assert.equal(goneRedirect.status, 404)
})

test('unauthenticated requests are rejected', async () => {
  assert.equal((await call('/api/links')).status, 401)
  assert.equal((await call('/api/analytics')).status, 401)
})

test('security guards block SSRF, traversal, deep GraphQL, CSV injection, and set headers', async () => {
  const health = await call('/api/health')
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(health.headers.get('x-frame-options'), 'DENY')
  assert.equal(health.headers.get('referrer-policy'), 'no-referrer')

  // Directory traversal blocked over raw HTTP (bypasses fetch URL normalization)
  const traversalStatus = await new Promise((resolve, reject) => {
    const req = http.get({ hostname: '127.0.0.1', port: server.address().port, path: '/%2e%2e/etc/passwd' }, res => {
      res.resume()
      resolve(res.statusCode)
    })
    req.on('error', reject)
  })
  assert.equal(traversalStatus, 400)

  const signup = await call('/api/auth/signup', {
    method: 'POST',
    body: { name: 'Sec User', email: 'sec@example.com', password: 'password123' },
  })
  const token = signup.data.token

  // SSRF / private / credential URLs blocked
  for (const url of [
    'http://127.0.0.1/secret',
    'http://169.254.169.254/latest/meta-data',
    'http://10.0.0.5/internal',
    'http://localhost:4000/api/health',
    'https://user:pass@example.com',
  ]) {
    const res = await call('/api/links', { method: 'POST', token, body: { url } })
    assert.equal(res.status, 400, `Expected SSRF block for ${url}`)
  }

  // GraphQL deep nesting blocked
  const deepGql = await call('/graphql', {
    method: 'POST',
    token,
    body: { query: '{ a { b { c { d { e { f } } } } } }' },
  })
  assert.equal(deepGql.status, 400)

  // CSV formula injection neutralized
  await call('/api/links', {
    method: 'POST',
    token,
    body: { url: 'https://example.com', title: '=cmd|calc', label: '+danger' },
  })
  const csv = await call('/api/export.csv', { token })
  assert.match(String(csv.data), /"'=cmd\|calc"/)
  assert.match(String(csv.data), /"'\+danger"/)
})

test('webhooks CRUD works, hides secret on list, and blocks SSRF targets', async () => {
  const signup = await call('/api/auth/signup', {
    method: 'POST',
    body: { name: 'Hook User', email: 'hook@example.com', password: 'password123' },
  })
  const token = signup.data.token

  const ssrf = await call('/api/webhooks', {
    method: 'POST',
    token,
    body: { url: 'http://127.0.0.1:8080/hook' },
  })
  assert.equal(ssrf.status, 400)

  const created = await call('/api/webhooks', {
    method: 'POST',
    token,
    body: { url: 'https://example.com/webhook', events: ['link.created', 'click.recorded'] },
  })
  assert.equal(created.status, 201)
  assert.ok(created.data.secret.startsWith('whsec_'))

  const listed = await call('/api/webhooks', { token })
  assert.equal(listed.status, 200)
  assert.equal(listed.data.webhooks.length, 1)
  assert.equal(listed.data.webhooks[0].secret, undefined)

  const removed = await call(`/api/webhooks/${created.data.webhook.id}`, { method: 'DELETE', token })
  assert.equal(removed.status, 200)
  assert.equal((await call('/api/webhooks', { token })).data.webhooks.length, 0)
})
