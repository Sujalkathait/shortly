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

function friendlyStatusError(status) {
  if (status === 401) return 'Your session expired. Please log in again.'
  if (status === 404) return 'The requested item could not be found.'
  if (status === 429) return 'Too many requests. Please wait a minute and try again.'
  if (status === 504) return 'The server took too long to respond. It may be waking up — please try again in a few seconds.'
  if (status >= 500) return 'The server is temporarily unavailable. Please try again in a moment.'
  return 'Something went wrong. Please check your input and try again.'
}

export async function checkBackend() {
  try {
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(10000) })
    const health = await res.json().catch(() => ({}))
    return res.ok && health.ok === true
  } catch { return false }
}

async function request(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get()
  let res
  try {
    res = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(25000),
    })
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new Error('The server took too long to respond. It may be waking up — please try again in a few seconds.')
    }
    throw new Error('Could not connect to the server. Please check your internet connection and try again.')
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || friendlyStatusError(res.status))
  return data
}

export const api = {
  signup: (name, email, password) => request('/api/auth/signup', { method: 'POST', body: { name, email, password } }),
  login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  forgot: email => request('/api/auth/forgot', { method: 'POST', body: { email } }),
  me: () => request('/api/me'),
  updateProfile: (name, email) => request('/api/me', { method: 'PATCH', body: { name, email } }),
  changePassword: (currentPassword, newPassword) =>
    request('/api/me/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
  deleteAccount: () => request('/api/me', { method: 'DELETE' }),
  preferences: prefs => request('/api/me/preferences', { method: 'PATCH', body: prefs }),
  sessions: () => request('/api/me/sessions'),
  revokeSession: id => request(`/api/me/sessions/${id}`, { method: 'DELETE' }),
  revokeOtherSessions: () => request('/api/me/sessions', { method: 'DELETE' }),
  links: () => request('/api/links'),
  createLink: payload => request('/api/links', { method: 'POST', body: payload }),
  deleteLink: id => request(`/api/links/${id}`, { method: 'DELETE' }),
  analytics: days => request(`/api/analytics?days=${days}&tz=${-new Date().getTimezoneOffset()}`),
  webhooks: () => request('/api/webhooks'),
  createWebhook: payload => request('/api/webhooks', { method: 'POST', body: payload }),
  deleteWebhook: id => request(`/api/webhooks/${id}`, { method: 'DELETE' }),
}
