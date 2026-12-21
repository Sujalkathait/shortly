// Shortly API client for the decoupled Next.js frontend.
// Uses NEXT_PUBLIC_API_URL in production, or http://localhost:4000 on local :3000.

export function getApiBase() {
  const configured = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '')
  if (configured) return configured
  if (typeof window !== 'undefined' && window.location.port === '3000') {
    return 'http://localhost:4000'
  }
  return ''
}

const store = {
  get(key) {
    if (typeof window === 'undefined') return null
    try { return window.localStorage.getItem(key) } catch { return null }
  },
  set(key, value) {
    if (typeof window === 'undefined') return
    try { window.localStorage.setItem(key, value) } catch { /* embedded view */ }
  },
  remove(key) {
    if (typeof window === 'undefined') return
    try { window.localStorage.removeItem(key) } catch { /* embedded view */ }
  },
}

export const tokenStore = {
  get: () => store.get('shortly-token'),
  set: token => store.set('shortly-token', token),
  clear: () => store.remove('shortly-token'),
}

export async function checkBackend() {
  try {
    const res = await fetch(`${getApiBase()}/api/health`, { signal: AbortSignal.timeout(2500) })
    const health = await res.json()
    return res.ok && health.ok === true
  } catch { return false }
}

async function request(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get()
  const res = await fetch(`${getApiBase()}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

export const api = {
  signup: (name, email, password) => request('/api/auth/signup', { method: 'POST', body: { name, email, password } }),
  login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } }),
  demo: () => request('/api/auth/demo', { method: 'POST' }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  forgot: email => request('/api/auth/forgot', { method: 'POST', body: { email } }),
  me: () => request('/api/me'),
  updateProfile: (name, email) => request('/api/me', { method: 'PATCH', body: { name, email } }),
  changePassword: (currentPassword, newPassword) =>
    request('/api/me/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
  deleteAccount: password => request('/api/me', { method: 'DELETE', body: { password } }),
  preferences: prefs => request('/api/me/preferences', { method: 'PATCH', body: prefs }),
  sessions: () => request('/api/me/sessions'),
  revokeSession: id => request(`/api/me/sessions/${id}`, { method: 'DELETE' }),
  revokeOtherSessions: () => request('/api/me/sessions', { method: 'DELETE' }),
  links: () => request('/api/links'),
  createLink: payload => request('/api/links', { method: 'POST', body: payload }),
  deleteLink: id => request(`/api/links/${id}`, { method: 'DELETE' }),
  analytics: days => request(`/api/analytics?days=${days}&tz=${-new Date().getTimezoneOffset()}`),
}
