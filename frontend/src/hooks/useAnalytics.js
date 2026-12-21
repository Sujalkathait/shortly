import { useEffect, useState } from 'react'
import { api } from '../services/api.js'

// Real analytics from the API when the backend is up; null in demo mode.
export function useAnalytics(backend, range, links) {
  const [result, setResult] = useState({ key: '', data: null, error: '' })
  const key = `${range}:${links.length}:${links.reduce((sum, link) => sum + link.clicks, 0)}`
  useEffect(() => {
    if (!backend) return
    let live = true
    api.analytics(parseInt(range))
      .then(data => { if (live) setResult({ key, data, error: '' }) })
      .catch(error => { if (live) setResult({ key, data: null, error: error.message || 'Could not load analytics.' }) })
    return () => { live = false }
  }, [backend, range, links, key])
  const current = backend && result.key === key ? result : null
  return { data: current?.data || null, error: current?.error || '', loading: !!backend && !current }
}
