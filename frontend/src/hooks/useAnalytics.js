import { useCallback, useEffect, useState } from 'react'
import { api } from '../services/api.js'

// Lightweight in-memory SWR cache (15s TTL) so switching between Dashboard,
// Analytics, and date ranges is instant without redundant API requests.
const CACHE_TTL_MS = 15_000
const analyticsCache = new Map()

export function invalidateAnalyticsCache() {
  analyticsCache.clear()
}

export function useAnalytics(range, links) {
  const [attempt, setAttempt] = useState(0)
  const key = `${range}:${links.length}:${links.reduce((sum, link) => sum + link.clicks, 0)}`
  const cached = analyticsCache.get(key)
  const isFresh = cached && Date.now() - cached.at < CACHE_TTL_MS

  const [result, setResult] = useState(() => (
    cached ? { key, data: cached.data, error: '' } : { key: '', data: null, error: '' }
  ))

  const retry = useCallback(() => {
    analyticsCache.delete(key)
    setResult({ key: '', data: null, error: '' })
    setAttempt(n => n + 1)
  }, [key])

  useEffect(() => {
    const entry = analyticsCache.get(key)
    if (entry && Date.now() - entry.at < CACHE_TTL_MS) {
      setResult({ key, data: entry.data, error: '' })
      return
    }
    let live = true
    api.analytics(parseInt(range))
      .then(data => {
        analyticsCache.set(key, { data, at: Date.now() })
        if (live) setResult({ key, data, error: '' })
      })
      .catch(error => {
        if (live) setResult({ key, data: null, error: error.message || 'Could not load analytics.' })
      })
    return () => { live = false }
  }, [range, key, attempt])

  const current = result.key === key ? result : (isFresh ? { data: cached.data, error: '' } : null)
  return { data: current?.data || null, error: current?.error || '', loading: !current, retry }
}
