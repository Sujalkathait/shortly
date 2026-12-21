// Shortly API client for Next.js.
// Always calls same-origin routes (/api/*); Next.js proxies them server-side
// to BACKEND_URL so the real backend host is never exposed to the browser.

export function getApiBase() {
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
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(4000) })
    const health = await res.json()
    return res.ok && health.ok === true
  } catch { return false }
}

async function request(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get()
  const res = await fetch(path, {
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
