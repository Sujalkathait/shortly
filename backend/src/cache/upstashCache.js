/** Fail-open Upstash Redis REST cache adapter. */
export function createUpstashCache({ url, token }) {
  async function command(args) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    })
    if (!res.ok) throw new Error(`Redis ${res.status}`)
    return (await res.json()).result
  }

  return {
    kind: 'upstash-redis',
    async get(key) {
      try {
        const value = await command(['GET', key])
        return value ? JSON.parse(value) : null
      } catch { return null }
    },
    async set(key, value, ttlSeconds = 300) {
      try { await command(['SET', key, JSON.stringify(value), 'EX', ttlSeconds]) } catch { /* fail-open */ }
    },
    async del(key) {
      try { await command(['DEL', key]) } catch { /* fail-open */ }
    },
    async ping() {
      try { return (await command(['PING'])) === 'PONG' } catch { return false }
    },
  }
}
