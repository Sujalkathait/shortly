import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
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

test('health + demo login seeds 5 links / 23 clicks', async () => {
  assert.equal((await call('/api/health')).data.ok, true)
  const demo = await call('/api/auth/demo', { method: 'POST' })
  assert.equal(demo.status, 200)
  const links = await call('/api/links', { token: demo.data.token })
  assert.equal(links.data.links.length, 5)
  assert.equal(links.data.links.reduce((s, l) => s + l.clicks, 0), 23)
  const analytics = await call('/api/analytics?days=7', { token: demo.data.token })
  assert.equal(analytics.data.totalClicks, 23)
  assert.equal(analytics.data.mostClicked.title, 'Google')
  assert.equal(analytics.data.trend.length, 7)
})

test('signup, create link with alias, duplicate alias rejected, redirect counts click', async () => {
  const signup = await call('/api/auth/signup', {
    method: 'POST',
    body: { name: 'Test User', email: 'test@example.com', password: 'password123' },
  })
  assert.equal(signup.status, 201)
  const token = signup.data.token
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

  const badDelete = await call('/api/me', { method: 'DELETE', token, body: { password: 'wrong' } })
  assert.equal(badDelete.status, 401)
  const deleted = await call('/api/me', { method: 'DELETE', token, body: { password: 'newpassword456' } })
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
